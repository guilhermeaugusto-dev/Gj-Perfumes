export interface PerfumeArquivado {
  id: string;
  nome: string;
  marca: string;
  volumeMl: number;
  preco: number;
  quantidade: number;
  imagemUrl: string | null;
  arquivadoEm: string;
}

export interface RespostaArquivados {
  dados: PerfumeArquivado[];

  paginacao: {
    pagina: number;
    limite: number;
    total: number;
    totalPaginas: number;
  };
}

/* Consultar perfumes arquivados */

export async function listarArquivados(
  busca: string,
  pagina: number,
  signal?: AbortSignal,
): Promise<RespostaArquivados> {

  const params = new URLSearchParams({
    pagina: String(pagina),
    limite: '12',
  });

  if (busca.trim()) {
    params.set('busca', busca.trim());
  }

  const response = await fetch(

    `/api/admin/perfumes/arquivados?${params.toString()}`,

    {
      credentials: 'same-origin',
      ...(signal ? { signal } : {}),
    },

  );

  if (response.status === 401) {

    throw new Error(
      'Sua sessão expirou. Entre novamente.',
    );

  }

  if (!response.ok) {

    throw new Error(
      'Não foi possível consultar a lixeira.',
    );

  }

  return response.json();
}

/* Restaurar perfume */

export async function restaurarPerfume(
  id: string,
): Promise<void> {

  const response = await fetch(

    `/api/admin/perfumes/${encodeURIComponent(id)}/restaurar`,

    {
      method: 'PATCH',
      credentials: 'same-origin',
    },

  );

  if (response.status === 401) {

    throw new Error(
      'Sua sessão expirou. Entre novamente.',
    );

  }

  if (response.status === 404) {

    throw new Error(
      'O perfume não está mais na lixeira.',
    );

  }

  if (!response.ok) {

    throw new Error(
      'Não foi possível restaurar o perfume.',
    );

  }

}