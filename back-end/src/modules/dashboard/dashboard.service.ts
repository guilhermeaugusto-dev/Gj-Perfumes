import { prisma } from '../../database/prisma.js';

const LIMITE_ESTOQUE_BAIXO = 3;
const LIMITE_ALERTAS = 6;

export async function buscarResumoDashboard() {
  const [
    totais,
    disponiveis,
    totalAlertas,
    alertas,
  ] = await prisma.$transaction(
    [

      /* Total de perfumes e unidades */

      prisma.perfume.aggregate({
        where: {
          arquivadoEm: null,
        },

        _count: {
          _all: true,
        },

        _sum: {
          quantidade: true,
        },
      }),

      /* Perfumes disponíveis */

      prisma.perfume.count({
        where: {
          arquivadoEm: null,

          quantidade: {
            gt: 0,
          },
        },
      }),

      /* Total de alertas */

      prisma.perfume.count({
        where: {
          arquivadoEm: null,

          quantidade: {
            lte: LIMITE_ESTOQUE_BAIXO,
          },
        },
      }),

      /* Listagem resumida dos alertas */

      prisma.perfume.findMany({
        where: {
          arquivadoEm: null,

          quantidade: {
            lte: LIMITE_ESTOQUE_BAIXO,
          },
        },

        orderBy: [
          { quantidade: 'asc' },
          { nome: 'asc' },
          { id: 'asc' },
        ],

        take: LIMITE_ALERTAS,

        select: {
          id: true,
          nome: true,
          marca: true,
          volumeMl: true,
          quantidade: true,
        },
      }),
    ],

    {
      isolationLevel: 'RepeatableRead',
    },
  );

  const totalPerfumes = totais._count._all;

  return {
    totalPerfumes,

    totalEstoque: totais._sum.quantidade ?? 0,

    disponiveis,

    esgotados: totalPerfumes - disponiveis,

    totalAlertas,

    limiteEstoqueBaixo: LIMITE_ESTOQUE_BAIXO,

    alertas,
  };
}