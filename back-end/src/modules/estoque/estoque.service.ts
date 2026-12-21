import { prisma } from '../../database/prisma.js';

import type {
  AtualizarEstoqueInput,
  ListarMovimentacoesInput,
} from './estoque.schema.js';
import type { Prisma } from '../../generated/prisma/client.js';

/* Atualizar estoque e registrar movimentação */

export async function atualizarEstoque(
  id: string,
  dados: AtualizarEstoqueInput,
  administradorId: string,
) {

  return prisma.$transaction(async (tx) => {

    /* Verificar se existe alteração de quantidade */

    if (dados.quantidade !== dados.quantidadeAnterior) {

      const perfumes =
        await tx.perfume.updateManyAndReturn({

          where: {
            id,

            arquivadoEm: null,

            quantidade: dados.quantidadeAnterior,
          },

          data: {
            quantidade: dados.quantidade,
          },

          select: {
            id: true,
            quantidade: true,
          },

        });

      const perfume = perfumes[0];

      /* Registrar movimentação */

      if (perfume) {

        await tx.movimentacaoEstoque.create({

          data: {
            tipo: 'ajuste',

            quantidadeAnterior:
              dados.quantidadeAnterior,

            quantidadePosterior:
              perfume.quantidade,

            perfumeId: perfume.id,

            administradorId,
          },

          select: {
            id: true,
          },

        });

        return {
          tipo: 'sucesso' as const,
          perfume,
        };

      }

    }

    /* Verificar situação atual do perfume */

    const perfumeAtual =
      await tx.perfume.findFirst({

        where: {
          id,
          arquivadoEm: null,
        },

        select: {
          id: true,
          quantidade: true,
        },

      });

    /* Perfume inexistente ou arquivado */

    if (!perfumeAtual) {

      return {
        tipo: 'nao_encontrado' as const,
      };

    }

    /* Nenhuma alteração necessária */

    if (
      dados.quantidade === dados.quantidadeAnterior &&
      perfumeAtual.quantidade === dados.quantidade
    ) {

      return {
        tipo: 'sucesso' as const,
        perfume: perfumeAtual,
      };

    }

    /* Conflito de quantidade */

    return {

      tipo: 'conflito' as const,

      quantidadeAtual:
        perfumeAtual.quantidade,

    };

  });

}
/* Consultar histórico de movimentações */

export async function listarMovimentacoes(
  filtros: ListarMovimentacoesInput,
) {

  const {
    busca,
    tipo,
    inicio,
    fim,
    pagina,
    limite,
  } = filtros;

  const where: Prisma.MovimentacaoEstoqueWhereInput = {};

  /* Pesquisa */

  if (busca) {

    const termo = busca.replace(
      /[\\%_]/g,
      '\\$&',
    );

    where.perfume = {
      is: {
        OR: [
          {
            nome: {
              contains: termo,
              mode: 'insensitive',
            },
          },
          {
            marca: {
              contains: termo,
              mode: 'insensitive',
            },
          },
        ],
      },
    };

  }

  /* Tipo de movimentação */

  if (tipo) {
    where.tipo = tipo;
  }

  /* Período */

  if (inicio || fim) {

    where.criadoEm = {
      ...(inicio ? { gte: new Date(inicio) } : {}),
      ...(fim ? { lt: new Date(fim) } : {}),
    };

  }

  /* Consulta paginada */

  const [movimentacoes, total] =
    await prisma.$transaction(

      [

        prisma.movimentacaoEstoque.findMany({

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
            quantidadeAnterior: true,
            quantidadePosterior: true,
            observacao: true,
            criadoEm: true,

            perfume: {
              select: {
                id: true,
                nome: true,
                marca: true,
                volumeMl: true,
              },
            },

            administrador: {
              select: {
                nome: true,
              },
            },
          },

        }),

        prisma.movimentacaoEstoque.count({
          where,
        }),

      ],

      {
        isolationLevel: 'RepeatableRead',
      },

    );

  return {

    dados: movimentacoes.map((item) => ({
      ...item,

      diferenca:
        item.quantidadePosterior -
        item.quantidadeAnterior,
    })),

    paginacao: {
      pagina,
      limite,
      total,
      totalPaginas: Math.ceil(total / limite),
    },

  };

}