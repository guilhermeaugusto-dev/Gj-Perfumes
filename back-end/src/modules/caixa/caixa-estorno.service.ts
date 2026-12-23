import { prisma } from '../../database/prisma.js';
import { Prisma } from '../../generated/prisma/client.js';
import { AppError } from '../../errors/AppError.js';

export async function registrarEstorno(
  vendaId: string,
  administradorId: string,
) {
  for (let tentativa = 1; tentativa <= 3; tentativa++) {
    try {
      return await prisma.$transaction(async (tx) => {
        const venda = await tx.venda.findUnique({
          where: { id: vendaId },
          select: { status: true },
        });

        if (!venda) {
          throw new AppError('Venda não encontrada.', 404);
        }

        if (venda.status !== 'cancelada') {
          throw new AppError(
            'Cancele a venda antes de registrar o estorno.',
            409,
          );
        }

        const entrada = await tx.movimentacaoCaixa.findFirst({
          where: {
            vendaId,
            tipo: 'entrada_venda',
          },
        });

        if (!entrada) {
          throw new AppError(
            'Esta venda não possui entrada registrada no caixa.',
            409,
          );
        }

        const existente = await tx.movimentacaoCaixa.findFirst({
          where: {
            vendaId,
            tipo: 'estorno_venda',
          },
        });

        if (existente) {
          return { estornadoEm: existente.criadoEm };
        }

        const estorno = await tx.movimentacaoCaixa.create({
          data: {
            tipo: 'estorno_venda',
            descricao: 'Estorno de venda cancelada',
            valor: entrada.valor,
            formaPagamento: entrada.formaPagamento,
            vendaId,
            administradorId,
          },
        });

        return { estornadoEm: estorno.criadoEm };
      }, {
        isolationLevel: 'Serializable',
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        ['P2034', 'P2002'].includes(error.code)
      ) {
        continue;
      }

      throw error;
    }
  }

  throw new AppError(
    'Não foi possível registrar o estorno. Tente novamente.',
    409,
  );
}