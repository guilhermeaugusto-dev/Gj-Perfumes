import { prisma } from '../../database/prisma.js';
import { Prisma } from '../../generated/prisma/client.js';

import type {
  CriarPerfumeInput,
  AtualizarPerfumeInput,
  AtualizarEstoqueInput,
} from './admin-perfumes.schema.js';

import {
  removerImagemSemReferencia,
} from '../imagens/imagens.service.js';
export async function criarPerfume(
  dados: CriarPerfumeInput
) {
  const perfume = await prisma.perfume.create({

    data: {
      nome: dados.nome,
      marca: dados.marca,
      descricao: dados.descricao,
      categoria: dados.categoria,
      volumeMl: dados.volumeMl,
      preco: dados.preco.toFixed(2),
      quantidade: dados.quantidade,
      imagemUrl: null,
      destaque: false,
      ordemDestaque: null,
    },

    select: {
      id: true,
      nome: true,
      marca: true,
      descricao: true,
      categoria: true,
      volumeMl: true,
      preco: true,
      quantidade: true,
      imagemUrl: true,
      destaque: true,
      criadoEm: true,
      atualizadoEm: true,
    },

  });

  return {
    ...perfume,
    preco: Number(perfume.preco),
  };
}
/* Atualizar perfume */

export async function atualizarPerfume(
  id: string,
  dados: AtualizarPerfumeInput
) {

  const { preco, ...outrosDados } = dados;

  const perfumes =
    await prisma.perfume.updateManyAndReturn({

      where: {
        id,
      },

      data: {
        ...outrosDados,

        ...(preco !== undefined
          ? { preco: preco.toFixed(2) }
          : {}),
      },

      select: {
        id: true,
        nome: true,
        marca: true,
        descricao: true,
        categoria: true,
        volumeMl: true,
        preco: true,
        quantidade: true,
        imagemUrl: true,
        destaque: true,
        criadoEm: true,
        atualizadoEm: true,
      },

    });

  const perfume = perfumes[0];

  if (!perfume) {
    return null;
  }

  return {
    ...perfume,
    preco: Number(perfume.preco),
  };

}
export async function excluirPerfume(
  id: string,
): Promise<boolean> {

  try {

    const perfume = await prisma.perfume.delete({

      where: {
        id,
      },

      select: {
        imagemUrl: true,
      },

    });

    await removerImagemSemReferencia(
      perfume.imagemUrl,
    );

    return true;

  } catch (error) {

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      return false;
    }

    throw error;
  }
}
/* Atualizar estoque */

export async function atualizarEstoque(
  id: string,
  dados: AtualizarEstoqueInput
) {

  const perfumes =
    await prisma.perfume.updateManyAndReturn({


      where: {
        id,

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

  if (perfume) {

    return {
      tipo: 'sucesso' as const,
      perfume,
    };

  }

  /* Verificar se o perfume ainda existe */

  const perfumeExistente =
    await prisma.perfume.findUnique({

      where: {
        id,
      },

      select: {
        quantidade: true,
      },

    });

  if (!perfumeExistente) {

    return {
      tipo: 'nao_encontrado' as const,
    };

  }

 

  return {

    tipo: 'conflito' as const,

    quantidadeAtual:
      perfumeExistente.quantidade,

  };

}