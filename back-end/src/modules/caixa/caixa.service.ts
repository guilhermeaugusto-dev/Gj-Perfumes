import { prisma } from '../../database/prisma.js';
import { Prisma } from '../../generated/prisma/client.js';

import type { ListarCaixaInput } from './caixa.schema.js';

export async function listarCaixa(filtros: ListarCaixaInput) {
  const {
    inicio,
    fim,
    tipo,
    formaPagamento,
    pagina,
    limite,
  } = filtros;

  const periodo: Prisma.MovimentacaoCaixaWhereInput = {
    ...(inicio || fim ? {
      criadoEm: {
        ...(inicio ? { gte: new Date(inicio) } : {}),
        ...(fim ? { lt: new Date(fim) } : {}),
      },
    } : {}),

    ...(formaPagamento ? { formaPagamento } : {}),
  };

  const where: Prisma.MovimentacaoCaixaWhereInput = {
    ...periodo,
    ...(tipo ? { tipo } : {}),
  };

  const [movimentacoes, total, grupos] =
    await prisma.$transaction([

      prisma.movimentacaoCaixa.findMany({
        where,

        skip: (pagina - 1) * limite,
        take: limite,

        orderBy: [
          { criadoEm: 'desc' },
          { id: 'desc' },
        ],

        select: {
          id: true,
          tipo: true,
          descricao: true,
          valor: true,
          formaPagamento: true,
          criadoEm: true,
          vendaId: true,

          recebimento: {
            select: {
              conta: {
                select: {
                  vendaId: true,
                },
              },
            },
          },

          administrador: {
            select: {
              nome: true,
            },
          },
        },
      }),

      prisma.movimentacaoCaixa.count({ where }),

      prisma.movimentacaoCaixa.groupBy({
        by: ['tipo', 'formaPagamento'],
        where: periodo,

        _sum: {
          valor: true,
        },
      }),

    ], {
      isolationLevel: 'RepeatableRead',
    });

  /* Calcular indicadores */

  let entradas = new Prisma.Decimal(0);
  let saidas = new Prisma.Decimal(0);
  let estornos = new Prisma.Decimal(0);

  for (const grupo of grupos) {
    const valor = grupo._sum.valor ?? new Prisma.Decimal(0);

    switch (grupo.tipo) {
      case 'entrada_venda':
      case 'entrada_manual':
      case 'recebimento_fiado':
        entradas = entradas.plus(valor);
        break;

      case 'saida_manual':
        saidas = saidas.plus(valor);
        break;

      case 'estorno_venda':
      case 'estorno_recebimento':
        estornos = estornos.plus(valor);
        break;
    }
  }

  /* Calcular saldo */

  const saldo = entradas
    .minus(saidas)
    .minus(estornos);

  return {
    resumo: {
      entradas: entradas.toFixed(2),
      saidas: saidas.toFixed(2),
      estornos: estornos.toFixed(2),
      saldo: saldo.toFixed(2),
    },

    porPagamento: grupos.map((grupo) => ({
      tipo: grupo.tipo,
      formaPagamento: grupo.formaPagamento,
      valor: grupo._sum.valor?.toFixed(2) ?? '0.00',
    })),

    dados: movimentacoes.map((item) => {
      const { recebimento, ...movimentacao } = item;

      return {
        ...movimentacao,

        vendaId:
          item.vendaId ??
          recebimento?.conta.vendaId ??
          null,

        valor: item.valor.toFixed(2),
      };
    }),

    paginacao: {
      pagina,
      limite,
      total,
      totalPaginas: Math.ceil(total / limite),
    },
  };
}