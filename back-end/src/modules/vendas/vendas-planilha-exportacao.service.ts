import { AppError } from '../../errors/AppError.js';
import { prisma } from '../../database/prisma.js';
import { Prisma } from '../../generated/prisma/client.js';
import type { ListarVendasInput } from './vendas.schema.js';
import {
  criarArquivoXlsx,
  type DefinicaoAba,
  type ValorCelula,
} from './vendas-planilha-xlsx.js';

function criarFiltroVendas(filtros: ListarVendasInput): Prisma.VendaWhereInput {
  const where: Prisma.VendaWhereInput = {};

  if (filtros.busca) {
    const termo = filtros.busca.replace(/[\\%_]/g, '\\$&');

    where.OR = [
      {
        clienteNome: {
          contains: termo,
          mode: 'insensitive',
        },
      },
      {
        itens: {
          some: {
            OR: [
              { nomePerfume: { contains: termo, mode: 'insensitive' } },
              { marcaPerfume: { contains: termo, mode: 'insensitive' } },
            ],
          },
        },
      },
    ];
  }

  if (filtros.status) where.status = filtros.status;
  if (filtros.formaPagamento) where.formaPagamento = filtros.formaPagamento;
  if (filtros.inicio || filtros.fim) {
    where.vendidoEm = {
      ...(filtros.inicio ? { gte: new Date(filtros.inicio) } : {}),
      ...(filtros.fim ? { lt: new Date(filtros.fim) } : {}),
    };
  }

  return where;
}

export async function exportarPlanilhaVendas(
  filtros: ListarVendasInput,
): Promise<Buffer> {
  const where = criarFiltroVendas(filtros);
  const [totalVendas, totalItens] = await Promise.all([
    prisma.venda.count({ where }),
    prisma.itemVenda.count({ where: { venda: where } }),
  ]);

  if (totalVendas > 20000 || totalItens > 50000) {
    throw new AppError(
      'O filtro retorna muitos registros. Restrinja o período para exportar.',
      413,
    );
  }

  const filtroDatas = filtros.inicio || filtros.fim
    ? {
        criadoEm: {
          ...(filtros.inicio ? { gte: new Date(filtros.inicio) } : {}),
          ...(filtros.fim ? { lt: new Date(filtros.fim) } : {}),
        },
      }
    : {};

  const [vendas, perfumes, movimentacoesEstoque, movimentacoesCaixa] =
    await Promise.all([
      prisma.venda.findMany({
        where,
        orderBy: [{ vendidoEm: 'asc' }, { id: 'asc' }],
        include: {
          itens: {
            include: {
              perfume: {
                select: { codigo: true, categoria: true },
              },
            },
          },
          administrador: { select: { nome: true } },
        },
      }),
      prisma.perfume.findMany({
        where: { arquivadoEm: null },
        orderBy: [{ nome: 'asc' }, { codigo: 'asc' }],
      }),
      prisma.movimentacaoEstoque.findMany({
        select: {
          perfumeId: true,
          tipo: true,
          quantidadeAnterior: true,
          quantidadePosterior: true,
        },
      }),
      prisma.movimentacaoCaixa.findMany({
        where: filtroDatas,
        orderBy: [{ criadoEm: 'asc' }, { id: 'asc' }],
        include: {
          venda: { select: { clienteNome: true } },
        },
        take: 50001,
      }),
    ]);

  if (movimentacoesCaixa.length > 50000) {
    throw new AppError(
      'O período selecionado contém muitas movimentações de caixa para exportar.',
      413,
    );
  }

  const linhasVendas: ValorCelula[][] = [];
  const clientes = new Map<string, {
    primeiro: Date;
    ultimo: Date;
    compras: number;
    total: number;
  }>();

  for (const venda of vendas) {
    for (const item of venda.itens) {
      const custo = item.custoUnitario?.toNumber() ?? null;
      const preco = item.precoUnitario.toNumber();

      linhasVendas.push([
        venda.vendidoEm,
        venda.clienteNome,
        item.nomePerfume,
        item.marcaPerfume,
        item.perfume.codigo,
        item.perfume.categoria,
        item.volumeMl,
        item.quantidade,
        custo,
        preco,
        item.subtotal.toNumber(),
        custo === null ? null : (preco - custo) * item.quantidade,
        venda.formaPagamento,
        venda.status,
        venda.id,
      ]);
    }

    if (venda.clienteNome && venda.status === 'registrada') {
      const nome = venda.clienteNome.trim();
      const atual = clientes.get(nome);

      if (!atual) {
        clientes.set(nome, {
          primeiro: venda.vendidoEm,
          ultimo: venda.vendidoEm,
          compras: 1,
          total: venda.total.toNumber(),
        });
      } else {
        atual.primeiro = new Date(
          Math.min(atual.primeiro.getTime(), venda.vendidoEm.getTime()),
        );
        atual.ultimo = new Date(
          Math.max(atual.ultimo.getTime(), venda.vendidoEm.getTime()),
        );
        atual.compras++;
        atual.total += venda.total.toNumber();
      }
    }
  }

  const totaisMovimentacao = new Map<string, { entradas: number; saidas: number }>();

  for (const movimento of movimentacoesEstoque) {
    const atual = totaisMovimentacao.get(movimento.perfumeId) ?? {
      entradas: 0,
      saidas: 0,
    };
    const quantidade = Math.abs(
      movimento.quantidadePosterior - movimento.quantidadeAnterior,
    );

    if (
      ['reposicao', 'fracionamento_entrada', 'estorno_venda']
        .includes(movimento.tipo)
    ) {
      atual.entradas += quantidade;
    } else {
      atual.saidas += quantidade;
    }

    totaisMovimentacao.set(movimento.perfumeId, atual);
  }

  const linhasProdutos: ValorCelula[][] = [];
  const linhasEstoque: ValorCelula[][] = [];

  for (const perfume of perfumes) {
    const custo = perfume.custoUnitario?.toNumber() ?? null;
    const preco = perfume.preco.toNumber();
    const movimento = totaisMovimentacao.get(perfume.id) ?? {
      entradas: 0,
      saidas: 0,
    };

    linhasProdutos.push([
      perfume.nome,
      perfume.codigo,
      perfume.marca,
      perfume.categoria,
      perfume.volumeMl,
      perfume.quantidade,
      movimento.entradas,
      movimento.saidas,
      custo,
      preco,
      custo === null ? null : preco - custo,
    ]);
    linhasEstoque.push([
      perfume.nome,
      perfume.codigo,
      perfume.marca,
      perfume.quantidade,
      custo,
      custo === null ? null : custo * perfume.quantidade,
      preco,
    ]);
  }

  const linhasClientes: ValorCelula[][] = [...clientes.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'pt-BR'))
    .map(([nome, dados]) => [
      nome,
      dados.primeiro,
      dados.ultimo,
      dados.compras,
      dados.total,
    ]);

  const vendasRegistradas = vendas.filter(
    (venda) => venda.status === 'registrada',
  );
  const faturamento = vendasRegistradas.reduce(
    (soma, venda) => soma + venda.total.toNumber(),
    0,
  );
  const lucro = vendasRegistradas.reduce(
    (soma, venda) =>
      soma + venda.itens.reduce((total, item) => {
        if (item.custoUnitario === null) return total;

        return total + (
          item.precoUnitario.toNumber() -
          item.custoUnitario.toNumber()
        ) * item.quantidade;
      }, 0),
    0,
  );
  const linhasCaixa: ValorCelula[][] = movimentacoesCaixa.map((movimento) => [
    movimento.criadoEm,
    movimento.tipo,
    movimento.descricao,
    movimento.formaPagamento,
    movimento.valor.toNumber(),
    movimento.venda?.clienteNome ?? '',
  ]);

  const abas: DefinicaoAba[] = [
    {
      nome: 'Vendas',
      cabecalhos: [
        'Data', 'Cliente', 'Perfume', 'Marca', 'Código', 'Tipo',
        'Volume (mL)', 'Qtd.', 'Custo Unit.', 'Preço Unit.',
        'Total Vend.', 'Lucro', 'Pagamento', 'Situação', 'Venda ID',
      ],
      larguras: [20, 26, 28, 22, 14, 16, 14, 10, 16, 16, 16, 16, 18, 14, 38],
      linhas: linhasVendas,
    },
    {
      nome: 'Produtos',
      cabecalhos: [
        'Perfume', 'Código', 'Marca', 'Tipo', 'Volume (mL)',
        'Estoque Atual', 'Entradas', 'Saídas', 'Custo Unit.',
        'Preço Venda', 'Margem Unit.',
      ],
      larguras: [28, 14, 22, 16, 14, 14, 12, 12, 16, 16, 16],
      linhas: linhasProdutos,
    },
    {
      nome: 'Estoque',
      cabecalhos: [
        'Perfume', 'Código', 'Marca', 'Estoque Atual',
        'Custo Unit.', 'Valor em Estoque', 'Preço Venda',
      ],
      larguras: [28, 14, 22, 14, 16, 18, 16],
      linhas: linhasEstoque,
    },
    {
      nome: 'Clientes',
      cabecalhos: [
        'Cliente', 'Data da 1ª Compra', 'Última Compra',
        'Total de Compras', 'Total',
      ],
      larguras: [28, 20, 20, 18, 16],
      linhas: linhasClientes,
    },
    {
      nome: 'Resumo',
      cabecalhos: ['Indicador', 'Valor'],
      larguras: [38, 28],
      linhas: [
        ['Vendas encontradas nos filtros', vendas.length],
        ['Vendas registradas', vendasRegistradas.length],
        ['Faturamento das vendas registradas', faturamento],
        ['Lucro bruto estimado', lucro],
        ['Perfumes ativos', perfumes.length],
        [
          'Unidades em estoque',
          perfumes.reduce((total, perfume) => total + perfume.quantidade, 0),
        ],
      ],
    },
    {
      nome: 'Caixa',
      cabecalhos: [
        'Data', 'Tipo', 'Descrição', 'Forma', 'Valor', 'Cliente',
      ],
      larguras: [20, 18, 40, 18, 16, 26],
      linhas: linhasCaixa,
    },
  ];

  return criarArquivoXlsx(abas);
}
