import { prisma } from '../../database/prisma.js';

import type { Prisma } from '../../generated/prisma/client.js';

import type {
  FiltrosPerfumes,
} from './catalogo.schema.js';

export async function listarPerfumes(
  filtros: FiltrosPerfumes,
) {
  const {
    busca,
    categoria,
    marca,
    status,
    destaque,
    promocaoDestaque,
    ordenacao,
    pagina,
    limite,
  } = filtros;

  const where: Prisma.PerfumeWhereInput = {
    arquivadoEm: null,
  };

  // Pesquisa por nome ou marca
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
  if (marca) {
  where.marca = marca;
}

  // Categoria
  if (categoria) {
    where.categoria = categoria;
  }

  // Disponibilidade
  if (status === 'disponivel') {
    where.quantidade = {
      gt: 0,
    };
  }

  if (status === 'esgotado') {
    where.quantidade = 0;
  }

  // Perfumes em destaque
  if (destaque !== undefined) {
    where.destaque = destaque;
  }

  if (promocaoDestaque !== undefined) {
    where.promocaoDestaque = promocaoDestaque;

    if (promocaoDestaque) {
      where.precoPromocional = {
        not: null,
      };
    }
  }

  // Ordenação
  let orderBy: Prisma.PerfumeOrderByWithRelationInput[];

  switch (ordenacao) {
    case 'menor_preco':
      orderBy = [
        { preco: 'asc' },
        { id: 'asc' },
      ];
      break;

    case 'maior_preco':
      orderBy = [
        { preco: 'desc' },
        { id: 'desc' },
      ];
      break;

    default:
      orderBy = [
        { nome: 'asc' },
        { id: 'asc' },
      ];
      case 'nome_desc':
  orderBy = [
    { nome: 'desc' },
    { id: 'desc' },
  ];
  break;
  }
  


if (destaque === true) {
  orderBy = [
    { ordemDestaque: 'asc' },
    { id: 'asc' },
  ];
}



const skip = (pagina - 1) * limite;
  const [perfumes, total] = await prisma.$transaction([
    prisma.perfume.findMany({
      where,
      orderBy,

      skip,
      take: limite,

      select: {
        id: true,
        nome: true,
        marca: true,
        descricao: true,
        categoria: true,
        volumeMl: true,
        preco: true,
        precoPromocional: true,
        quantidade: true,
        imagemUrl: true,
        imagensUrl: true,
        destaque: true,
        promocaoDestaque: true,
        condicoesDesconto: true,
      },
    }),

    prisma.perfume.count({
      where,
    }),
  ], {
    isolationLevel: 'RepeatableRead',
  });

  return {
    dados: perfumes.map((perfume) => ({
      ...perfume,

      preco: Number(perfume.preco),
      precoPromocional:
        perfume.precoPromocional !== null
          ? Number(perfume.precoPromocional)
          : null,

      status:
        perfume.quantidade > 0
          ? 'disponivel'
          : 'esgotado',
    })),

    paginacao: {
      pagina,
      limite,
      total,
      totalPaginas: Math.ceil(total / limite),
    },
  };
}
export async function listarMarcas() {
  const marcas = await prisma.perfume.groupBy({
    by: ['marca'],

    where: {
      arquivadoEm: null,
    },

    orderBy: {
      marca: 'asc',
    },
  });

  return marcas.map((item) => item.marca);
}
export async function buscarPerfumePorId(
  id: string,
) {
  const perfume = await prisma.perfume.findFirst({
    where: {
      id,
      arquivadoEm: null,
    },

    select: {
      id: true,
      nome: true,
      marca: true,
      descricao: true,
      categoria: true,
      volumeMl: true,
      preco: true,
      precoPromocional: true,
      quantidade: true,
      imagemUrl: true,
      imagensUrl: true,
      destaque: true,
      promocaoDestaque: true,
      condicoesDesconto: true,
    },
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

    status:
      perfume.quantidade > 0
        ? 'disponivel'
        : 'esgotado',
  };
}