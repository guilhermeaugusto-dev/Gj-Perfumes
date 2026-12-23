import { prisma } from '../../database/prisma.js';
import { Prisma } from '../../generated/prisma/client.js';
import { AppError } from '../../errors/AppError.js';

import type {
  CriarMovimentacaoInput,
} from './caixa.schema.js';

export async function criarMovimentacao(
  dados: CriarMovimentacaoInput,
  administradorId: string,
) {
  const valor = new Prisma.Decimal(dados.valor);

  try {
    const movimentacao = await prisma.movimentacaoCaixa.create({
      data: {
        chaveOperacao: dados.chaveOperacao,
        tipo: dados.tipo,
        descricao: dados.descricao,
        valor,
        formaPagamento: dados.formaPagamento,
        administradorId,
      },

      select: {
        id: true,
      },
    });

    return {
      id: movimentacao.id,
      repetida: false,
    };

  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      const existente = await prisma.movimentacaoCaixa.findUnique({
        where: {
          chaveOperacao: dados.chaveOperacao,
        },
      });

      if (
        existente &&
        existente.tipo === dados.tipo &&
        existente.descricao === dados.descricao &&
        existente.valor.eq(valor) &&
        existente.formaPagamento === dados.formaPagamento &&
        existente.administradorId === administradorId
      ) {
        return {
          id: existente.id,
          repetida: true,
        };
      }

      if (existente) {
        throw new AppError(
          'Esta chave de operação já foi utilizada.',
          409,
        );
      }
    }

    throw error;
  }
}