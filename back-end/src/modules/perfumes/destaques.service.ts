import { prisma } from '../../database/prisma.js';

import {
  Prisma,
} from '../../generated/prisma/client.js';

const MAX_DESTAQUES = 4;

export async function definirDestaque(
  id: string,
  destaque: boolean,
) {
  for (let tentativa = 1; tentativa <= 3; tentativa++) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          const perfume = await tx.perfume.findUnique({
            where: { id },

            select: {
              id: true,
              destaque: true,
            },
          });

          if (!perfume) {
            return null;
          }

          // Não altera se já estiver nesse estado

          if (perfume.destaque === destaque) {
            return perfume;
          }

          // Buscar os destaques na ordem atual

          const atuais = await tx.perfume.findMany({
            where: {
              destaque: true,
            },

            orderBy: {
              ordemDestaque: 'asc',
            },

            select: {
              id: true,
            },
          });

          const ids = atuais
            .map((item) => item.id)
            .filter((item) => item !== id);

          // Inserir o novo destaque na primeira posição

          const novosDestaques = destaque
            ? [id, ...ids].slice(0, MAX_DESTAQUES)
            : ids;

          // Limpar posições anteriores

          await tx.perfume.updateMany({
            where: {
              destaque: true,
            },

            data: {
              destaque: false,
              ordemDestaque: null,
            },
          });

          // Atualizar as posições

          for (const [indice, perfumeId]
            of novosDestaques.entries()) {

            await tx.perfume.update({
              where: {
                id: perfumeId,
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

    } catch (erro) {
      const conflito =
        erro instanceof
          Prisma.PrismaClientKnownRequestError &&
        (
          erro.code === 'P2034' ||
          erro.code === 'P2002'
        );

      if (conflito && tentativa < 3) {
        continue;
      }

      throw erro;
    }
  }

  throw new Error(
    'Não foi possível atualizar os destaques',
  );
}