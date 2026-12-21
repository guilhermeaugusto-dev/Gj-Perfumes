import { prisma } from '../../database/prisma.js';
import { Prisma } from '../../generated/prisma/client.js';
import { AppError } from '../../errors/AppError.js';

export async function cancelarVenda(
  id: string,
  administradorId: string,
) {
  for (let tentativa = 1; tentativa <= 3; tentativa++) {
    try {
      return await prisma.$transaction(async (tx) => {

        const venda = await tx.venda.findUnique({
          where: { id },
          include: {
            itens: {
              orderBy: { perfumeId: 'asc' },
            },
          },
        });

        if (!venda) {
          throw new AppError('Venda não encontrada.', 404);
        }

        if (venda.status === 'cancelada') {
          return {
            canceladoEm: venda.canceladoEm,
            repetida: true,
          };
        }

        if (venda.formaPagamento === 'fiado') {
          throw new AppError(
            'O cancelamento de vendas a prazo ainda não está disponível.',
            409,
          );
        }

        const canceladoEm = new Date();

        const resultado = await tx.venda.updateMany({
          where: {
            id,
            status: 'registrada',
          },
          data: {
            status: 'cancelada',
            canceladoEm,
          },
        });

        if (resultado.count !== 1) {
          throw new AppError('A venda foi alterada.', 409);
        }

        for (const item of venda.itens) {

          const [perfume] = await tx.perfume.updateManyAndReturn({
            where: {
              id: item.perfumeId,
              quantidade: {
                lte: 1000000 - item.quantidade,
              },
            },
            data: {
              quantidade: {
                increment: item.quantidade,
              },
            },
            select: {
              quantidade: true,
            },
          });

          if (!perfume) {
            throw new AppError(
              'Não foi possível restaurar o estoque.',
              409,
            );
          }

          await tx.movimentacaoEstoque.create({
            data: {
              tipo: 'estorno_venda',
              perfumeId: item.perfumeId,
              administradorId,
              operacaoId: venda.id,
              quantidadeAnterior:
                perfume.quantidade - item.quantidade,
              quantidadePosterior: perfume.quantidade,
              observacao: 'Cancelamento de venda',
            },
          });
        }

        return {
          canceladoEm,
          repetida: false,
        };

      }, {
        isolationLevel: 'Serializable',
      });

    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2034'
      ) {
        continue;
      }

      throw error;
    }
  }

  throw new AppError(
    'Conflito ao cancelar a venda. Tente novamente.',
    409,
  );
}