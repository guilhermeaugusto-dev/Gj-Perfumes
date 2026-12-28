import { createHash } from 'node:crypto';

import { z } from 'zod';

import { AppError } from '../../errors/AppError.js';
import { prisma } from '../../database/prisma.js';
import { Prisma } from '../../generated/prisma/client.js';

const formaPagamentoSchema = z.enum([
  'pix',
  'dinheiro',
  'debito',
  'credito',
]);

const linhaImportacaoSchema = z.strictObject({
  numeroLinha: z.number().int().min(2).max(5001),
  codigo: z.string().trim().min(1).max(30),
  clienteNome: z.string().trim().max(150).nullable(),
  vendidoEm: z.iso.date(),
  quantidade: z.number().int().min(1).max(10000),
  precoUnitario: z.number().positive().max(99999999.99),
  total: z.number().nonnegative().max(99999999.99),
  custoUnitario: z.number().nonnegative().max(99999999.99).nullable(),
  formaPagamento: formaPagamentoSchema,
});

const pacoteImportacaoSchema = z.strictObject({
  arquivoHash: z.string().regex(/^[a-f0-9]{64}$/),
  linhas: z.array(linhaImportacaoSchema).max(5000),
});

type LinhaImportacao = z.infer<typeof linhaImportacaoSchema> & {
  chaveOperacao: string;
  dataVenda: Date;
  totalBruto: Prisma.Decimal;
  desconto: Prisma.Decimal;
  valorTotal: Prisma.Decimal;
};

type ErroImportacao = {
  linha: number;
  codigo?: string;
  mensagem: string;
};

function criarChaveOperacao(arquivoHash: string, numeroLinha: number): string {
  const hash = createHash('sha1')
    .update(`${arquivoHash}:${numeroLinha}`)
    .digest();

  hash[6] = ((hash[6] ?? 0) & 0x0f) | 0x50;
  hash[8] = ((hash[8] ?? 0) & 0x3f) | 0x80;

  const hex = hash.subarray(0, 16).toString('hex');

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join('-');
}

function converterLinha(
  linha: z.infer<typeof linhaImportacaoSchema>,
  arquivoHash: string,
): LinhaImportacao {
  const dataVenda = new Date(`${linha.vendidoEm}T12:00:00.000Z`);
  const totalBruto = new Prisma.Decimal(
    (linha.precoUnitario * linha.quantidade).toFixed(2),
  );
  const valorTotal = new Prisma.Decimal(linha.total.toFixed(2));

  if (valorTotal.gt(totalBruto)) {
    throw new AppError(
      `O total informado na linha ${linha.numeroLinha} excede o valor bruto.`,
      400,
    );
  }

  return {
    ...linha,
    chaveOperacao: criarChaveOperacao(arquivoHash, linha.numeroLinha),
    dataVenda,
    totalBruto,
    desconto: totalBruto.minus(valorTotal),
    valorTotal,
  };
}

export function validarPacoteImportacaoVendas(dados: unknown) {
  const validacao = pacoteImportacaoSchema.safeParse(dados);

  if (!validacao.success) {
    throw new AppError('Os dados da planilha são inválidos.', 400);
  }

  const linhas = validacao.data.linhas.map((linha) =>
    converterLinha(linha, validacao.data.arquivoHash),
  );

  if (new Set(linhas.map((linha) => linha.numeroLinha)).size !== linhas.length) {
    throw new AppError('A planilha contém números de linha repetidos.', 400);
  }

  return { arquivoHash: validacao.data.arquivoHash, linhas };
}

function mesmaVendaImportada(
  existente: {
    vendidoEm: Date;
    clienteNome: string | null;
    formaPagamento: string;
    total: Prisma.Decimal;
    itens: {
      perfumeId: string;
      quantidade: number;
      precoUnitario: Prisma.Decimal;
    }[];
  },
  linha: LinhaImportacao,
  perfumeId: string,
) {
  return (
    existente.vendidoEm.getTime() === linha.dataVenda.getTime() &&
    existente.clienteNome === linha.clienteNome &&
    existente.formaPagamento === linha.formaPagamento &&
    existente.total.eq(linha.valorTotal) &&
    existente.itens.length === 1 &&
    existente.itens[0]?.perfumeId === perfumeId &&
    existente.itens[0]?.quantidade === linha.quantidade &&
    existente.itens[0]?.precoUnitario.eq(
      linha.precoUnitario.toFixed(2),
    )
  );
}

async function verificarLinhasImportacao(linhas: LinhaImportacao[]) {
  const codigos = [...new Set(linhas.map((linha) => linha.codigo))];
  const [perfumes, vendasExistentes] = await Promise.all([
    prisma.perfume.findMany({
      where: { codigo: { in: codigos } },
      select: {
        id: true,
        codigo: true,
        nome: true,
        quantidade: true,
        controlaEstoque: true,
        arquivadoEm: true,
      },
    }),
    prisma.venda.findMany({
      where: {
        chaveOperacao: {
          in: linhas.map((linha) => linha.chaveOperacao),
        },
      },
      include: {
        itens: {
          select: {
            perfumeId: true,
            quantidade: true,
            precoUnitario: true,
          },
        },
      },
    }),
  ]);
  const porCodigo = new Map(perfumes.map((perfume) => [perfume.codigo, perfume]));
  const estoqueProjetado = new Map(perfumes.map(
    (perfume) => [perfume.codigo, perfume.quantidade],
  ));
  const vendasPorChave = new Map(
    vendasExistentes.map((venda) => [venda.chaveOperacao, venda]),
  );
  const validas: LinhaImportacao[] = [];
  const repetidas = new Set<number>();
  const erros: ErroImportacao[] = [];

  for (const linha of linhas) {
    const perfume = porCodigo.get(linha.codigo);

    if (!perfume || perfume.arquivadoEm) {
      erros.push({
        linha: linha.numeroLinha,
        codigo: linha.codigo,
        mensagem: 'Código de perfume não encontrado no catálogo.',
      });
      continue;
    }

    const existente = vendasPorChave.get(linha.chaveOperacao);

    if (existente) {
      if (mesmaVendaImportada(existente, linha, perfume.id)) {
        repetidas.add(linha.numeroLinha);
        continue;
      }

      erros.push({
        linha: linha.numeroLinha,
        codigo: linha.codigo,
        mensagem: 'Esta linha já foi importada com dados diferentes.',
      });
      continue;
    }

    if (!perfume.controlaEstoque) {
      erros.push({
        linha: linha.numeroLinha,
        codigo: linha.codigo,
        mensagem: 'O perfume não possui controle de estoque ativo.',
      });
      continue;
    }

    const disponivel = estoqueProjetado.get(linha.codigo) ?? 0;

    if (disponivel < linha.quantidade) {
      erros.push({
        linha: linha.numeroLinha,
        codigo: linha.codigo,
        mensagem: `Estoque insuficiente (${disponivel} disponível).`,
      });
      continue;
    }

    estoqueProjetado.set(linha.codigo, disponivel - linha.quantidade);
    validas.push(linha);
  }

  return { validas, repetidas, erros };
}

export async function analisarImportacaoVendas(dados: unknown) {
  const pacote = validarPacoteImportacaoVendas(dados);
  const { validas, repetidas, erros } =
    await verificarLinhasImportacao(pacote.linhas);

  return {
    arquivoHash: pacote.arquivoHash,
    linhas: validas.map((linha) => ({
      numeroLinha: linha.numeroLinha,
      codigo: linha.codigo,
      clienteNome: linha.clienteNome,
      vendidoEm: linha.vendidoEm,
      quantidade: linha.quantidade,
      precoUnitario: linha.precoUnitario,
      total: linha.valorTotal.toFixed(2),
      custoUnitario: linha.custoUnitario,
      formaPagamento: linha.formaPagamento,
    })),
    linhasValidas: validas.length,
    repetidas: repetidas.size,
    linhasComErro: erros.length,
    totalVendas: validas.reduce(
      (total, linha) => total.plus(linha.valorTotal),
      new Prisma.Decimal(0),
    ).toFixed(2),
    erros,
  };
}

async function registrarLinhaImportada(
  linha: LinhaImportacao,
  administradorId: string,
): Promise<'importada' | 'repetida'> {
  return prisma.$transaction(async (tx) => {
    const existente = await tx.venda.findUnique({
      where: { chaveOperacao: linha.chaveOperacao },
      include: {
        itens: {
          select: {
            perfumeId: true,
            quantidade: true,
            precoUnitario: true,
          },
        },
      },
    });

    if (existente) {
      const perfume = await tx.perfume.findUnique({
        where: { codigo: linha.codigo },
        select: { id: true },
      });

      if (
        perfume &&
        mesmaVendaImportada(existente, linha, perfume.id)
      ) {
        return 'repetida';
      }

      throw new AppError(
        'Esta linha já foi importada com dados diferentes.',
        409,
      );
    }

    const perfume = await tx.perfume.findUnique({
      where: { codigo: linha.codigo },
      select: {
        id: true,
        nome: true,
        marca: true,
        volumeMl: true,
        custoUnitario: true,
        quantidade: true,
        controlaEstoque: true,
        arquivadoEm: true,
      },
    });

    if (!perfume || perfume.arquivadoEm) {
      throw new AppError('Código de perfume não encontrado no catálogo.', 404);
    }

    if (!perfume.controlaEstoque) {
      throw new AppError('O perfume não possui controle de estoque ativo.', 409);
    }

    if (perfume.quantidade < linha.quantidade) {
      throw new AppError(
        `Estoque insuficiente para ${perfume.nome} (${perfume.quantidade} disponível).`,
        409,
      );
    }

    const custoUnitario = linha.custoUnitario === null
      ? perfume.custoUnitario
      : new Prisma.Decimal(linha.custoUnitario.toFixed(2));

    const venda = await tx.venda.create({
      data: {
        chaveOperacao: linha.chaveOperacao,
        clienteNome: linha.clienteNome,
        formaPagamento: linha.formaPagamento,
        totalBruto: linha.totalBruto,
        desconto: linha.desconto,
        total: linha.valorTotal,
        vendidoEm: linha.dataVenda,
        administradorId,
        itens: {
          create: {
            perfumeId: perfume.id,
            nomePerfume: perfume.nome,
            marcaPerfume: perfume.marca,
            volumeMl: perfume.volumeMl,
            quantidade: linha.quantidade,
            precoUnitario: new Prisma.Decimal(
              linha.precoUnitario.toFixed(2),
            ),
            custoUnitario,
            subtotal: linha.totalBruto,
          },
        },
      },
      select: { id: true },
    });

    const atualizacao = await tx.perfume.updateMany({
      where: {
        id: perfume.id,
        arquivadoEm: null,
        controlaEstoque: true,
        quantidade: perfume.quantidade,
      },
      data: {
        quantidade: { decrement: linha.quantidade },
      },
    });

    if (atualizacao.count !== 1) {
      throw new AppError('O estoque foi alterado; tente importar novamente.', 409);
    }

    await tx.movimentacaoEstoque.create({
      data: {
        tipo: 'venda',
        quantidadeAnterior: perfume.quantidade,
        quantidadePosterior: perfume.quantidade - linha.quantidade,
        observacao: 'Importação da planilha de vendas',
        operacaoId: venda.id,
        criadoEm: linha.dataVenda,
        perfumeId: perfume.id,
        administradorId,
      },
    });

    if (linha.valorTotal.gt(0)) {
      await tx.movimentacaoCaixa.create({
        data: {
          tipo: 'entrada_venda',
          descricao: 'Venda importada da planilha',
          valor: linha.valorTotal,
          formaPagamento: linha.formaPagamento,
          criadoEm: linha.dataVenda,
          vendaId: venda.id,
          administradorId,
        },
      });
    }

    return 'importada';
  }, {
    isolationLevel: 'Serializable',
  });
}

export async function importarVendasPlanilha(
  dados: unknown,
  administradorId: string,
) {
  const pacote = validarPacoteImportacaoVendas(dados);
  const { validas, repetidas, erros: errosAnalise } =
    await verificarLinhasImportacao(pacote.linhas);
  const erros = [...errosAnalise];
  let importadas = 0;
  let ignoradas = 0;

  for (const linha of validas) {
    try {
      const resultado = await registrarLinhaImportada(
        linha,
        administradorId,
      );

      if (resultado === 'repetida') {
        ignoradas++;
      } else {
        importadas++;
      }
    } catch (error) {
      erros.push({
        linha: linha.numeroLinha,
        codigo: linha.codigo,
        mensagem: error instanceof Error
          ? error.message
          : 'Não foi possível importar esta venda.',
      });
    }
  }

  return {
    importadas,
    repetidas: repetidas.size + ignoradas,
    linhasComErro: erros.length,
    erros: erros.slice(0, 50),
  };
}
