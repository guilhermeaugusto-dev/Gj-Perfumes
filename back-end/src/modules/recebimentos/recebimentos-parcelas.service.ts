import { prisma } from '../../database/prisma.js';
import { Prisma } from '../../generated/prisma/client.js';
import { AppError } from '../../errors/AppError.js';

export async function alterarVencimentoParcela(
  contaId: string,
  parcelaId: string,
  vencimento: string,
) {
  const novaData = new Date(`${vencimento}T00:00:00.000Z`);

  try {
    return await prisma.$transaction(async (tx) => {

      const parcela = await tx.parcelaContaReceber.findFirst({
        where: {
          id: parcelaId,
          contaId,
        },

        include: {
          conta: {
            include: {
              venda: {
                select: { status: true },
              },
            },
          },
        },
      });

      if (!parcela) {
        throw new AppError('Parcela não encontrada.', 404);
      }

      if (
        parcela.status === 'quitada' ||
        parcela.status === 'cancelada' ||
        parcela.conta.status === 'quitada' ||
        parcela.conta.status === 'cancelada' ||
        parcela.conta.venda.status === 'cancelada'
      ) {
        throw new AppError(
          'O vencimento desta parcela não pode ser alterado.',
          409,
        );
      }

      /* Alterar vencimento */

      await tx.parcelaContaReceber.update({
        where: { id: parcelaId },

        data: {
          vencimento: novaData,
        },
      });

      /* Buscar próximo vencimento */

      const proxima = await tx.parcelaContaReceber.findFirst({
        where: {
          contaId,
          status: { in: ['pendente', 'parcial'] },
        },

        orderBy: [
          { vencimento: 'asc' },
          { numero: 'asc' },
        ],

        select: {
          vencimento: true,
        },
      });

      await tx.contaReceber.update({
        where: { id: contaId },

        data: {
          proximoVencimento: proxima?.vencimento ?? null,
        },
      });

      return {
        vencimento,

        proximoVencimento:
          proxima?.vencimento.toISOString().slice(0, 10) ?? null,
      };

    }, {
      isolationLevel: 'Serializable',
    });

  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2034'
    ) {
      throw new AppError(
        'A conta foi alterada. Atualize os dados e tente novamente.',
        409,
      );
    }

    throw error;
  }
}