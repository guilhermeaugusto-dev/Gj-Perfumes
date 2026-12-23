import { z } from 'zod';
import { prisma } from '../../database/prisma.js';

import { Prisma } from '../../generated/prisma/client.js';
import type {
  ListarVendasInput,
  ResumoFinanceiroInput,
} from './vendas.schema.js';
/* Campos resumidos */

const vendaSelect = {
  id: true,
  chaveOperacao: true,
  clienteNome: true,
  formaPagamento: true,
  status: true,
  totalBruto: true,
  desconto: true,
  total: true,
  vendidoEm: true,
  canceladoEm: true,

  administrador: {
    select: {
      nome: true,
    },
  },

  _count: {
    select: {
      itens: true,
    },
  },
} satisfies Prisma.VendaSelect;

type VendaResumo = Prisma.VendaGetPayload<{
  select: typeof vendaSelect;
}>;

/* Adaptar venda */

function adaptarVenda(venda: VendaResumo) {
  const { _count, ...dados } = venda;

  return {
    ...dados,

    totalBruto: venda.totalBruto.toFixed(2),
    desconto: venda.desconto.toFixed(2),
    total: venda.total.toFixed(2),

    totalItens: _count.itens,
  };
}

/* Listar vendas */

export async function listarVendas(
  filtros: ListarVendasInput,
) {
  const {
    busca,
    status,
    formaPagamento,
    inicio,
    fim,
    pagina,
    limite,
  } = filtros;

  const where: Prisma.VendaWhereInput = {};

  /* Pesquisa */

  if (busca) {
    const termo = busca.replace(/[\\%_]/g, '\\$&');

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
              {
                nomePerfume: {
                  contains: termo,
                  mode: 'insensitive',
                },
              },
              {
                marcaPerfume: {
                  contains: termo,
                  mode: 'insensitive',
                },
              },
            ],
          },
        },
      },
    ];

    const identificador = z.uuid().safeParse(busca);

    if (identificador.success) {
      where.OR.push(
        { id: identificador.data },
        { chaveOperacao: identificador.data },
      );
    }
  }

  if (status) {
    where.status = status;
  }

  if (formaPagamento) {
    where.formaPagamento = formaPagamento;
  }

  if (inicio || fim) {
    where.vendidoEm = {
      ...(inicio ? { gte: new Date(inicio) } : {}),
      ...(fim ? { lt: new Date(fim) } : {}),
    };
  }

  /* Paginação */

  const [vendas, total] = await prisma.$transaction([
    prisma.venda.findMany({
      where,

      skip: (pagina - 1) * limite,
      take: limite,

      orderBy: [
        { vendidoEm: 'desc' },
        { id: 'desc' },
      ],

      select: vendaSelect,
    }),

    prisma.venda.count({ where }),

  ], {
    isolationLevel: 'RepeatableRead',
  });

  return {
    dados: vendas.map(adaptarVenda),

    paginacao: {
      pagina,
      limite,
      total,
      totalPaginas: Math.ceil(total / limite),
    },
  };
}

/* Consultar detalhes da venda */

export async function buscarVendaPorId(id: string) {
  const venda = await prisma.venda.findUnique({
    where: { id },

    select: {
      ...vendaSelect,

      /* Conta a receber */

      contaReceber: {
        select: {
          id: true,
          valorRecebido: true,
          status: true,
        },
      },

      /* Movimentações de vendas à vista */

      movimentacoesCaixa: {
        where: {
          tipo: {
            in: [
              'entrada_venda',
              'estorno_venda',
            ],
          },
        },

        select: {
          tipo: true,
          criadoEm: true,
        },
      },

      /* Produtos vendidos */

      itens: {
        orderBy: [
          { nomePerfume: 'asc' },
          { id: 'asc' },
        ],

        select: {
          id: true,
          perfumeId: true,
          nomePerfume: true,
          marcaPerfume: true,
          volumeMl: true,
          quantidade: true,
          precoUnitario: true,
          custoUnitario: true,
          subtotal: true,
        },
      },
    },
  });

  if (!venda) {
    return null;
  }

  const {
    itens,
    movimentacoesCaixa,
    contaReceber,
    ...resumo
  } = venda;

  /* Verificar se todos os produtos possuem custo */

  const custoCompleto =
    itens.length > 0 &&
    itens.every(
      (item) => item.custoUnitario !== null,
    );

  /* Calcular custo total dos produtos */

  const custoTotal = custoCompleto
    ? itens.reduce(
        (total, item) =>
          total.plus(
            item.custoUnitario?.mul(item.quantidade) ?? 0,
          ),
        new Prisma.Decimal(0),
      )
    : null;

  /* Calcular lucro bruto */

  const lucroBruto =
    venda.status !== 'cancelada' &&
    custoTotal !== null
      ? venda.total.minus(custoTotal)
      : null;

  /* Calcular margem bruta */

  const margemBruta =
    lucroBruto !== null &&
    venda.total.gt(0)
      ? lucroBruto.div(venda.total).mul(100)
      : null;

  /* Retornar detalhes */

  return {
    ...adaptarVenda(resumo),

    /* Resultado financeiro */

    custoTotal:
      custoTotal?.toFixed(2) ?? null,

    lucroBruto:
      lucroBruto?.toFixed(2) ?? null,

    margemBruta:
      margemBruta?.toFixed(2) ?? null,

    /* Dados da venda a prazo */

    contaReceber: contaReceber
      ? {
          id: contaReceber.id,

          valorRecebido:
            contaReceber.valorRecebido.toFixed(2),

          status: contaReceber.status,
        }
      : null,

    /* Controle financeiro das vendas à vista */

    entradaCaixa: movimentacoesCaixa.some(
      (item) => item.tipo === 'entrada_venda',
    ),

    estornadoEm: movimentacoesCaixa.find(
      (item) => item.tipo === 'estorno_venda',
    )?.criadoEm ?? null,

    /* Produtos vendidos */

    itens: itens.map((item) => ({
      ...item,

      precoUnitario:
        item.precoUnitario.toFixed(2),

      custoUnitario:
        item.custoUnitario?.toFixed(2) ?? null,

      subtotal:
        item.subtotal.toFixed(2),
    })),
  };
}
interface ResumoFinanceiroConsulta {
  totalVendas: number;
  vendasSemCusto: number;
  faturamento: Prisma.Decimal;
  custoTotal: Prisma.Decimal;
}

/* Consultar resumo financeiro */

export async function buscarResumoFinanceiro(
  filtros: ResumoFinanceiroInput,
) {
  const [resumo] = await prisma.$queryRaw<
    ResumoFinanceiroConsulta[]
  >`
    WITH custos AS (
      SELECT
        v.id,
        v.total,

        COALESCE(
          SUM(i."custoUnitario" * i.quantidade),
          0
        ) AS custo,

        (
          COUNT(i.id) > 0
          AND COUNT(i.id) = COUNT(i."custoUnitario")
        ) AS completo

      FROM vendas v

      LEFT JOIN itens_venda i
        ON i."vendaId" = v.id

      WHERE v.status = 'registrada'
        AND v."vendidoEm" >= ${filtros.inicio}::timestamptz
        AND v."vendidoEm" < ${filtros.fim}::timestamptz

      GROUP BY v.id, v.total
    )

    SELECT
      COUNT(*)::int AS "totalVendas",

      (
        COUNT(*) FILTER (WHERE NOT completo)
      )::int AS "vendasSemCusto",

      COALESCE(SUM(total), 0) AS faturamento,

      COALESCE(SUM(custo), 0) AS "custoTotal"

    FROM custos
  `;

  if (!resumo) {
    throw new Error(
      'Não foi possível calcular o resumo financeiro.',
    );
  }

  const custoCompleto = resumo.vendasSemCusto === 0;

  const custoTotal = custoCompleto
    ? resumo.custoTotal
    : null;

  const lucroBruto = custoTotal !== null
    ? resumo.faturamento.minus(custoTotal)
    : null;

  const margemBruta =
    lucroBruto !== null && resumo.faturamento.gt(0)
      ? lucroBruto
          .div(resumo.faturamento)
          .mul(100)
      : null;

  return {
    totalVendas: resumo.totalVendas,

    vendasSemCusto: resumo.vendasSemCusto,

    faturamento: resumo.faturamento.toFixed(2),

    custoTotal: custoTotal?.toFixed(2) ?? null,

    lucroBruto: lucroBruto?.toFixed(2) ?? null,

    margemBruta: margemBruta?.toFixed(2) ?? null,
  };
}