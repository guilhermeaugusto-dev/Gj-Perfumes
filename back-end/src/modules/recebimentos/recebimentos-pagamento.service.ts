import { prisma } from '../../database/prisma.js';
import { Prisma } from '../../generated/prisma/client.js';
import { AppError } from '../../errors/AppError.js';

import type {
  RegistrarRecebimentoInput,
} from './recebimentos.schema.js';

export async function registrarRecebimento(
  contaId: string,
  dados: RegistrarRecebimentoInput,
  administradorId: string,
) {
  const valor = new Prisma.Decimal(dados.valor.toFixed(2));

  for (let tentativa = 1; ; tentativa++) {
    try {
      return await prisma.$transaction(async (tx) => {

        /* Impedir duplicação */

        const existente = await tx.recebimentoConta.findUnique({
          where: {
            chaveOperacao: dados.chaveOperacao,
          },
        });

        if (existente) {
          if (
            existente.contaId !== contaId ||
            existente.parcelaId !== dados.parcelaId ||
            existente.administradorId !== administradorId ||
            !existente.valor.eq(valor) ||
            existente.formaPagamento !== dados.formaPagamento
          ) {
            throw new AppError(
              'Esta chave de operação já foi utilizada.',
              409,
            );
          }

          return {
            id: existente.id,
            repetida: true,
          };
        }

        /* Buscar parcela e conta */

        const parcela = await tx.parcelaContaReceber.findFirst({
          where: {
            id: dados.parcelaId,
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

        const { conta } = parcela;

        if (
          parcela.status === 'quitada' ||
          parcela.status === 'cancelada' ||
          conta.status === 'cancelada' ||
          conta.status === 'quitada' ||
          conta.venda.status === 'cancelada'
        ) {
          throw new AppError(
            'Esta parcela não pode receber pagamentos.',
            409,
          );
        }

        /* Validar saldo */

        const saldo = parcela.valorOriginal.minus(
          parcela.valorRecebido,
        );

        const saldoConta = conta.valorOriginal.minus(
          conta.valorRecebido,
        );

        if (valor.lte(0) || valor.gt(saldo) || valor.gt(saldoConta)) {
          throw new AppError(
            'O valor informado é inválido ou superior ao saldo.',
            400,
          );
        }

        /* Atualizar parcela */

        const recebidoParcela = parcela.valorRecebido.plus(valor);

        await tx.parcelaContaReceber.update({
          where: { id: parcela.id },

          data: {
            valorRecebido: recebidoParcela,

            status: recebidoParcela.eq(parcela.valorOriginal)
              ? 'quitada'
              : 'parcial',
          },
        });

        /* Consultar parcelas restantes */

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

        /* Validar saldo da conta */

        const recebidoConta = conta.valorRecebido.plus(valor);

        const saldoParcelas = abertas.reduce(
          (total, item) =>
            total.plus(
              item.valorOriginal.minus(item.valorRecebido),
            ),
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

            status: recebidoConta.eq(conta.valorOriginal)
              ? 'quitada'
              : 'parcial',

            proximoVencimento: abertas[0]?.vencimento ?? null,
          },
        });

        /* Registrar recebimento */

        const recebimento = await tx.recebimentoConta.create({
          data: {
            chaveOperacao: dados.chaveOperacao,
            contaId,
            parcelaId: parcela.id,
            valor,
            formaPagamento: dados.formaPagamento,
            administradorId,
          },

          select: { id: true },
        });

        /* Registrar entrada no caixa */

        await tx.movimentacaoCaixa.create({
          data: {
            tipo: 'recebimento_fiado',
            descricao: `Recebimento da parcela ${parcela.numero}`,
            valor,
            formaPagamento: dados.formaPagamento,
            recebimentoId: recebimento.id,
            administradorId,
          },
        });

        return {
          id: recebimento.id,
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
          'Não foi possível concluir o recebimento. Tente novamente com a mesma chave.',
          409,
        );
      }
    }
  }
}