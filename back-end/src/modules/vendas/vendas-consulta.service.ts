import { z } from 'zod';

import { prisma } from '../../database/prisma.js';

import type {
  Prisma,
} from '../../generated/prisma/client.js';

import type {
  ListarVendasInput,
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

/* Adaptar resumo */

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

    const termo = busca.replace(
      /[\\%_]/g,
      '\\$&',
    );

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

  const [vendas, total] = await prisma.$transaction(

    [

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

      prisma.venda.count({
        where,
      }),

    ],

    {
      isolationLevel: 'RepeatableRead',
    },

  );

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

export async function buscarVendaPorId(
  id: string,
) {

  const venda = await prisma.venda.findUnique({

    where: {
      id,
    },

    select: {

      ...vendaSelect,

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

  const { itens, ...resumo } = venda;

  return {

    ...adaptarVenda(resumo),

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