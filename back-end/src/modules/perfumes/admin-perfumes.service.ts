import { prisma } from '../../database/prisma.js';
import { Prisma } from '../../generated/prisma/client.js';

import type {
  CriarPerfumeInput,
  AtualizarPerfumeInput,
  ListarArquivadosInput,
} from './admin-perfumes.schema.js';



/* Campos retornados pela API */

const perfumeSelect = {
  id: true,
  codigo: true,
  nome: true,
  marca: true,
  descricao: true,
  categoria: true,
  volumeMl: true,
  custoUnitario: true,
  preco: true,
  quantidade: true,
  imagemUrl: true,
  destaque: true,
  criadoEm: true,
  atualizadoEm: true,
} satisfies Prisma.PerfumeSelect;

/* Cadastrar perfume */
/* Cadastrar perfume e registrar saldo inicial */

export async function criarPerfume(
  dados: CriarPerfumeInput,
  administradorId: string,
) {

  return prisma.$transaction(async (tx) => {

    const perfume = await tx.perfume.create({

      data: {
        codigo: dados.codigo ?? null,

        nome: dados.nome,
        marca: dados.marca,
        descricao: dados.descricao,
        categoria: dados.categoria,
        volumeMl: dados.volumeMl,

        custoUnitario:
          dados.custoUnitario != null
            ? dados.custoUnitario.toFixed(2)
            : null,

        preco: dados.preco.toFixed(2),
        quantidade: dados.quantidade,
        imagemUrl: null,
        destaque: false,
        ordemDestaque: null,
      },

      select: perfumeSelect,

    });

    /* Registrar saldo inicial */

    if (perfume.quantidade > 0) {

      await tx.movimentacaoEstoque.create({

        data: {
          tipo: 'saldo_inicial',

          quantidadeAnterior: 0,

          quantidadePosterior:
            perfume.quantidade,

          perfumeId: perfume.id,

          administradorId,
        },

        select: {
          id: true,
        },

      });

    }

    return {
      ...perfume,

      preco: Number(perfume.preco),

      custoUnitario:
        perfume.custoUnitario !== null
          ? Number(perfume.custoUnitario)
          : null,
    };

  });

}

/* Atualizar perfume */

export async function atualizarPerfume(
  id: string,
  dados: AtualizarPerfumeInput,
) {

  const {
    preco,
    custoUnitario,
    ...outrosDados
  } = dados;

  const perfumes =
    await prisma.perfume.updateManyAndReturn({

      where: {
        id,
        arquivadoEm: null,
      },

      data: {
        ...outrosDados,

        ...(preco !== undefined
          ? { preco: preco.toFixed(2) }
          : {}),

        ...(custoUnitario !== undefined
          ? {
              custoUnitario:
                custoUnitario === null
                  ? null
                  : custoUnitario.toFixed(2),
            }
          : {}),
      },

      select: perfumeSelect,

    });

  const perfume = perfumes[0];

  if (!perfume) {
    return null;
  }

  return {
    ...perfume,

    preco: Number(perfume.preco),

    custoUnitario:
      perfume.custoUnitario !== null
        ? Number(perfume.custoUnitario)
        : null,
  };

}
/* Excluir perfume */

/* Arquivar perfume */

export async function arquivarPerfume(
  id: string,
): Promise<boolean> {

  const resultado = await prisma.perfume.updateMany({

    where: {
      id,
      arquivadoEm: null,
    },

    data: {
      arquivadoEm: new Date(),
      destaque: false,
      ordemDestaque: null,
    },

  });

  return resultado.count > 0;
}
export async function listarPerfumesArquivados(
  filtros: ListarArquivadosInput,
) {

  const {
    busca,
    pagina,
    limite,
  } = filtros;

  const where: Prisma.PerfumeWhereInput = {
    arquivadoEm: {
      not: null,
    },
  };

  /* Pesquisa por perfume ou marca */

  if (busca) {

    const termo = busca.replace(
      /[\\%_]/g,
      '\\$&',
    );

    where.OR = [
      {
        nome: {
          contains: termo,
          mode: 'insensitive',
        },
      },
      {
        marca: {
          contains: termo,
          mode: 'insensitive',
        },
      },
    ];

  }

  const skip = (pagina - 1) * limite;


  const [perfumes, total] = await prisma.$transaction(

    [

      prisma.perfume.findMany({
        where,

        skip,
        take: limite,

        orderBy: [
          { arquivadoEm: 'desc' },
          { id: 'asc' },
        ],

        select: {
          ...perfumeSelect,
          arquivadoEm: true,
        },

      }),

      prisma.perfume.count({
        where,
      }),

    ],

    {
      isolationLevel: 'RepeatableRead',
    },

  );

  return {

    dados: perfumes.map((perfume) => ({
      ...perfume,
      preco: Number(perfume.preco),
    })),

    paginacao: {
      pagina,
      limite,
      total,
      totalPaginas: Math.ceil(total / limite),
    },

  };
}
export async function restaurarPerfume(
  id: string,
): Promise<boolean> {

  const resultado = await prisma.perfume.updateMany({

    where: {
      id,

      arquivadoEm: {
        not: null,
      },

    },

    data: {
      arquivadoEm: null,
      destaque: false,
      ordemDestaque: null,
    },

  });

  return resultado.count > 0;
}


export async function buscarPerfumeAdministrativo(
  id: string,
) {

  const perfume = await prisma.perfume.findFirst({

    where: {
      id,
      arquivadoEm: null,
    },

    select: perfumeSelect,

  });

  if (!perfume) {
    return null;
  }

  return {
    ...perfume,

    preco: Number(perfume.preco),

    custoUnitario:
      perfume.custoUnitario !== null
        ? Number(perfume.custoUnitario)
        : null,
  };

}