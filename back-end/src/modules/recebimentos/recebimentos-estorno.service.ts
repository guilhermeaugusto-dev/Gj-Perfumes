import { prisma } from '../../database/prisma.js';
import { Prisma } from '../../generated/prisma/client.js';
import { AppError } from '../../errors/AppError.js';

export async function estornarRecebimento(
  contaId: string,
  recebimentoId: string,
  administradorId: string,
) {
  for (let tentativa = 1; ; tentativa++) {
    try {
      return await prisma.$transaction(async (tx) => {

        /* Buscar recebimento */

        const recebimento = await tx.recebimentoConta.findFirst({
          where: {
            id: recebimentoId,
            contaId,
          },

          include: {
            parcela: true,

            conta: {
              include: {
                venda: {
                  select: { status: true },
                },
              },
            },

            movimentacoesCaixa: {
              where: {
                tipo: {
                  in: ['recebimento_fiado', 'estorno_recebimento'],
                },
              },
            },
          },
        });

        if (!recebimento) {
          throw new AppError('Recebimento não encontrado.', 404);
        }

        /* Impedir estorno duplicado */

        const existente = recebimento.movimentacoesCaixa.find(
          (item) => item.tipo === 'estorno_recebimento',
        );

        if (existente) {
          return {
            id: existente.id,
            estornadoEm: existente.criadoEm,
            repetida: true,
          };
        }

        const { parcela, conta } = recebimento;

        if (!parcela || parcela.contaId !== contaId) {
          throw new AppError(
            'Somente pagamentos de parcelas podem ser estornados.',
            400,
          );
        }

        if (
          parcela.status === 'cancelada' ||
          conta.status === 'cancelada' ||
          conta.venda.status === 'cancelada'
        ) {
          throw new AppError('Esta conta está cancelada.', 409);
        }

        /* Confirmar movimentação financeira original */

        const entrada = recebimento.movimentacoesCaixa.find(
          (item) => item.tipo === 'recebimento_fiado',
        );

        if (
          !entrada ||
          !entrada.valor.eq(recebimento.valor) ||
          entrada.formaPagamento !== recebimento.formaPagamento ||
          recebimento.valor.lte(0)
        ) {
          throw new AppError(
            'Movimentação financeira original inválida.',
            409,
          );
        }

        /* Recalcular valores recebidos */

        const recebidoParcela = parcela.valorRecebido.minus(
          recebimento.valor,
        );

        const recebidoConta = conta.valorRecebido.minus(
          recebimento.valor,
        );

        if (
          recebidoParcela.lt(0) ||
          recebidoParcela.gte(parcela.valorOriginal) ||
          recebidoConta.lt(conta.valorEntrada) ||
          recebidoConta.gte(conta.valorOriginal)
        ) {
          throw new AppError('Saldo de recebimento inconsistente.', 409);
        }

        /* Reabrir parcela */

        await tx.parcelaContaReceber.update({
          where: { id: parcela.id },

          data: {
            valorRecebido: recebidoParcela,

            status: recebidoParcela.eq(0)
              ? 'pendente'
              : 'parcial',
          },
        });

        /* Buscar parcelas abertas */

        const abertas = await tx.parcelaContaReceber.findMany({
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
            valorOriginal: true,
            valorRecebido: true,
          },
        });

        const saldoParcelas = abertas.reduce(
          (total, item) =>
            total.plus(item.valorOriginal.minus(item.valorRecebido)),
          new Prisma.Decimal(0),
        );

        if (!saldoParcelas.eq(conta.valorOriginal.minus(recebidoConta))) {
          throw new AppError(
            'O saldo da conta está inconsistente com as parcelas.',
            409,
          );
        }

        /* Atualizar conta */

        await tx.contaReceber.update({
          where: { id: contaId },

          data: {
            valorRecebido: recebidoConta,

            status: recebidoConta.eq(0)
              ? 'pendente'
              : 'parcial',

            proximoVencimento: abertas[0]?.vencimento ?? null,
          },
        });

        /* Registrar estorno no caixa */

        const estorno = await tx.movimentacaoCaixa.create({
          data: {
            tipo: 'estorno_recebimento',
            descricao: `Estorno de recebimento da parcela ${parcela.numero}`,
            valor: recebimento.valor,
            formaPagamento: recebimento.formaPagamento,
            recebimentoId: recebimento.id,
            administradorId,
          },

          select: {
            id: true,
            criadoEm: true,
          },
        });

        return {
          id: estorno.id,
          estornadoEm: estorno.criadoEm,
          repetida: false,
        };

      }, {
        isolationLevel: 'Serializable',
      });

    } catch (error) {
      const conflito =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        ['P2034', 'P2002'].includes(error.code);

      if (!conflito) {
        throw error;
      }

      if (tentativa >= 3) {
        throw new AppError(
          'Não foi possível concluir o estorno. Tente novamente.',
          409,
        );
      }
    }
  }
}