import type {
  Perfume,
  PerfumeCategory,
  PerfumeStatus,
} from '../types/perfume';

interface PerfumeApi extends Omit<Perfume, 'imagemUrl' | 'imagensUrl'> {
  imagemUrl: string | null;
  imagensUrl: string[];
  status: PerfumeStatus;
}

export interface FiltrosCatalogo {
  busca?: string | undefined;
  categoria?: PerfumeCategory | undefined;
  marca?: string | undefined;
status?: PerfumeStatus | 'baixo' | undefined;
  destaque?: boolean | undefined;
  promocaoDestaque?: boolean | undefined;

  ordenacao?:
    | 'nome'
    | 'nome_desc'
    | 'menor_preco'
    | 'maior_preco'
    | undefined;

  pagina?: number;
  limite?: number;
}

export interface RespostaCatalogo {
  dados: Perfume[];

  paginacao: {
    pagina: number;
    limite: number;
    total: number;
    totalPaginas: number;
  };
}

interface RespostaCatalogoApi {
  dados: PerfumeApi[];
  paginacao: RespostaCatalogo['paginacao'];
}

function adaptarPerfume(item: PerfumeApi): Perfume {
  const imagensUrl = item.imagemUrl &&
    !item.imagensUrl.includes(item.imagemUrl)
    ? [item.imagemUrl, ...item.imagensUrl]
    : item.imagensUrl;

  return {
    id: item.id,
    nome: item.nome,
    marca: item.marca,
    descricao: item.descricao,
    categoria: item.categoria,
    volumeMl: item.volumeMl,
    preco: item.preco,
    precoPromocional: item.precoPromocional,
    quantidade: item.quantidade,
    destaque: item.destaque,
    promocaoDestaque: item.promocaoDestaque,
    condicoesDesconto: item.condicoesDesconto,
    imagensUrl,

    ...(item.imagemUrl
      ? { imagemUrl: item.imagemUrl }
      : {}),
  };
}

export async function listarPerfumes(
  filtros: FiltrosCatalogo = {},
  signal?: AbortSignal,
): Promise<RespostaCatalogo> {
  const params = new URLSearchParams();

  if (filtros.busca?.trim()) {
    params.set('busca', filtros.busca.trim());
  }

  if (filtros.categoria) {
    params.set('categoria', filtros.categoria);
  }

  if (filtros.marca) {
    params.set('marca', filtros.marca);
  }

  if (filtros.status) {
    params.set('status', filtros.status);
  }

  if (filtros.destaque !== undefined) {
    params.set(
      'destaque',
      String(filtros.destaque),
    );
  }

  if (filtros.promocaoDestaque !== undefined) {
    params.set(
      'promocaoDestaque',
      String(filtros.promocaoDestaque),
    );
  }

  if (filtros.ordenacao) {
    params.set('ordenacao', filtros.ordenacao);
  }

  params.set(
    'pagina',
    String(filtros.pagina ?? 1),
  );

  params.set(
    'limite',
    String(filtros.limite ?? 12),
  );

  const response = await fetch(
    `/api/perfumes?${params.toString()}`,
    {
      method: 'GET',
      ...(signal ? { signal } : {}),
    },
  );

  if (!response.ok) {
    throw new Error(
      'Não foi possível carregar os perfumes',
    );
  }

  const resultado: RespostaCatalogoApi =
    await response.json();

  return {
    dados: resultado.dados.map(adaptarPerfume),
    paginacao: resultado.paginacao,
  };
}


export async function listarMarcas(
  signal?: AbortSignal,
): Promise<string[]> {
  const response = await fetch(
    '/api/perfumes/marcas',
    {
      ...(signal ? { signal } : {}),
    },
  );

  if (!response.ok) {
    throw new Error(
      'Não foi possível carregar as marcas',
    );
  }

  return response.json();
}
export async function buscarPerfumePorId(
  id: string,
  signal?: AbortSignal,
): Promise<Perfume | null> {
  const response = await fetch(
    `/api/perfumes/${encodeURIComponent(id)}`,
    {
      method: 'GET',
      ...(signal ? { signal } : {}),
    },
  );

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(
      'Não foi possível consultar o perfume',
    );
  }

  const perfume: PerfumeApi =
    await response.json();

  return adaptarPerfume(perfume);
}