import { prisma } from '../../database/prisma.js';
import { Prisma } from '../../generated/prisma/client.js';
import { AppError } from '../../errors/AppError.js';

import type { CancelarVendaInput } from './vendas.schema.js';

/* Cancelar conta a receber */

async function cancelarContaPrazo(
  tx: Prisma.TransactionClient,
  vendaId: string,
  administradorId: string,
  dados: CancelarVendaInput,
) {
  const conta = await tx.contaReceber.findUnique({
    where: { vendaId },

    include: {
      parcelas: true,

      recebimentos: {
        include: {
          movimentacoesCaixa: {
            where: {
              tipo: {
                in: ['recebimento_fiado', 'estorno_recebimento'],
              },
            },
          },
        },
      },
    },
  });

  if (!conta || conta.status === 'cancelada') {
    throw new AppError('Conta a receber inválida.', 409);
  }

  /* Identificar recebimentos não estornados */

  const ativos = conta.recebimentos.filter((recebimento) => {
    const entrada = recebimento.movimentacoesCaixa.find(
      (item) => item.tipo === 'recebimento_fiado',
    );

    const estorno = recebimento.movimentacoesCaixa.find(
      (item) => item.tipo === 'estorno_recebimento',
    );

    if (
      !entrada ||
      !entrada.valor.eq(recebimento.valor) ||
      entrada.formaPagamento !== recebimento.formaPagamento ||
      recebimento.formaPagamento === 'fiado' ||
      recebimento.valor.lte(0) ||
      (
        estorno &&
        (
          !estorno.valor.eq(recebimento.valor) ||
          estorno.formaPagamento !== recebimento.formaPagamento
        )
      )
    ) {
      throw new AppError(
        'Movimentações financeiras inconsistentes.',
        409,
      );
    }

    return !estorno;
  });

  const totalRecebido = ativos.reduce(
    (total, item) => total.plus(item.valor),
    new Prisma.Decimal(0),
  );

  if (!totalRecebido.eq(conta.valorRecebido)) {
    throw new AppError(
      'O saldo da conta está inconsistente com os recebimentos.',
      409,
    );
  }

  /* Confirmar devolução */

  if (
    totalRecebido.gt(0) &&
    (
      !dados.confirmarDevolucaoRecebimentos ||
      dados.valorDevolucaoConfirmado === undefined
    )
  ) {
    throw new AppError(
      'Confirme a devolução dos valores recebidos.',
      409,
    );
  }

  if (
    dados.valorDevolucaoConfirmado !== undefined &&
    !totalRecebido.eq(dados.valorDevolucaoConfirmado)
  ) {
    throw new AppError(
      'O valor recebido foi alterado. Atualize os dados.',
      409,
    );
  }

  /* Registrar estornos */

  for (const recebimento of ativos) {
    await tx.movimentacaoCaixa.create({
      data: {
        tipo: 'estorno_recebimento',
        descricao: 'Estorno por cancelamento de venda a prazo',
        valor: recebimento.valor,
        formaPagamento: recebimento.formaPagamento,
        recebimentoId: recebimento.id,
        administradorId,
      },
    });
  }

  /* Cancelar parcelas */

  await tx.parcelaContaReceber.updateMany({
    where: {
      contaId: conta.id,
    },

    data: {
      status: 'cancelada',
      valorRecebido: 0,
    },
  });

  /* Cancelar conta */

  await tx.contaReceber.update({
    where: {
      id: conta.id,
    },

    data: {
      status: 'cancelada',
      valorRecebido: 0,
      proximoVencimento: null,
    },
  });
}

/* Cancelar venda */

export async function cancelarVenda(
  id: string,
  administradorId: string,

  dados: CancelarVendaInput = {
    confirmarDevolucaoRecebimentos: false,
  },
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

        /* Impedir cancelamento duplicado */

        if (venda.status === 'cancelada') {
          return {
            canceladoEm: venda.canceladoEm,
            repetida: true,
          };
        }

        /* Cancelar venda a prazo */

        if (venda.formaPagamento === 'fiado') {
          await cancelarContaPrazo(
            tx,
            venda.id,
            administradorId,
            dados,
          );
        }

        /* Cancelar venda */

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

        /* Restaurar estoque */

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

          /* Registrar movimentação de estoque */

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
      const conflito =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        ['P2034', 'P2002'].includes(error.code);

      if (!conflito) {
        throw error;
      }
    }
  }

  throw new AppError(
    'Conflito ao cancelar a venda. Tente novamente.',
    409,
  );
}