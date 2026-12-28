import { prisma } from '../../database/prisma.js';
import { Prisma } from '../../generated/prisma/client.js';
import { AppError } from '../../errors/AppError.js';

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
  precoPromocional: true,
  quantidade: true,
  imagemUrl: true,
  imagensUrl: true,
  destaque: true,
  promocaoDestaque: true,
  condicoesDesconto: true,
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
        precoPromocional:
          dados.precoPromocional !== null
            ? dados.precoPromocional.toFixed(2)
            : null,
        quantidade: dados.quantidade,
        imagemUrl: null,
        destaque: false,
        promocaoDestaque: dados.promocaoDestaque,
        condicoesDesconto: dados.condicoesDesconto,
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
      precoPromocional:
        perfume.precoPromocional !== null
          ? Number(perfume.precoPromocional)
          : null,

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
    precoPromocional,
    custoUnitario,
    ...outrosDados
  } = dados;

  if (preco !== undefined && precoPromocional === undefined) {
    const atual = await prisma.perfume.findFirst({
      where: {
        id,
        arquivadoEm: null,
      },
      select: {
        precoPromocional: true,
      },
    });

    if (
      atual?.precoPromocional !== null &&
      atual?.precoPromocional !== undefined &&
      preco <= Number(atual.precoPromocional)
    ) {
      throw new AppError(
        'O preço de venda não pode ficar abaixo do preço promocional. Ajuste o desconto na tela de Descontos.',
      );
    }
  }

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

        ...(precoPromocional !== undefined
          ? {
              precoPromocional:
                precoPromocional === null
                  ? null
                  : precoPromocional.toFixed(2),
            }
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
    precoPromocional:
      perfume.precoPromocional !== null
        ? Number(perfume.precoPromocional)
        : null,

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
      precoPromocional:
        perfume.precoPromocional !== null
          ? Number(perfume.precoPromocional)
          : null,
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
    precoPromocional:
      perfume.precoPromocional !== null
        ? Number(perfume.precoPromocional)
        : null,

    custoUnitario:
      perfume.custoUnitario !== null
        ? Number(perfume.custoUnitario)
        : null,
  };

}