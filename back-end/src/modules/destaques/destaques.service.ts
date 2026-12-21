import { prisma } from '../../database/prisma.js';

import { Prisma } from '../../generated/prisma/client.js';

const LIMITE_DESTAQUES = 4;
const MAX_TENTATIVAS = 3;

export async function definirDestaque(
  id: string,
  destaque: boolean,
) {

  for (let tentativa = 1; ; tentativa++) {

    try {

      return await prisma.$transaction(

        async (tx) => {

          /* Verificar se o perfume está ativo */

          const perfume = await tx.perfume.findFirst({
            where: {
              id,
              arquivadoEm: null,
            },

            select: {
              id: true,
            },
          });

          if (!perfume) {
            return null;
          }

          /* Buscar destaques atuais */

          const destaques =
            await tx.perfume.findMany({

              where: {
                destaque: true,
                arquivadoEm: null,
              },

              orderBy: [
                { ordemDestaque: 'asc' },
                { id: 'asc' },
              ],

              take: LIMITE_DESTAQUES,

              select: {
                id: true,
              },

            });

          let ids = destaques.map(
            (item) => item.id,
          );

          /* Adicionar ou retirar destaque */

          if (destaque) {

            if (!ids.includes(id)) {
              ids.unshift(id);
            }

          } else {

            ids = ids.filter(
              (item) => item !== id,
            );

          }

          /* Manter somente quatro perfumes */

          ids = ids.slice(0, LIMITE_DESTAQUES);

          /* Limpar posições antigas */

          await tx.perfume.updateMany({

            where: {
              OR: [
                { destaque: true },

                {
                  ordemDestaque: {
                    not: null,
                  },
                },
              ],
            },

            data: {
              destaque: false,
              ordemDestaque: null,
            },

          });

          /* Reorganizar as posições */

          for (const [indice, perfumeId] of ids.entries()) {

            await tx.perfume.updateMany({

              where: {
                id: perfumeId,
                arquivadoEm: null,
              },

              data: {
                destaque: true,
                ordemDestaque: indice + 1,
              },

            });

          }

          return {
            id,
            destaque,
          };

        },

        {
          isolationLevel: 'Serializable',
        },

      );

    } catch (error) {

      const conflito =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (
          error.code === 'P2034' ||
          error.code === 'P2002'
        );

      if (
        !conflito ||
        tentativa >= MAX_TENTATIVAS
      ) {
        throw error;
      }

    }

  }

}