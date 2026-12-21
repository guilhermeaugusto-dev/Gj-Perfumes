export type TipoMovimentacao =
  | 'saldo_inicial'
  | 'reposicao'
  | 'ajuste'
  | 'venda'
  | 'estorno_venda'
  | 'fracionamento_entrada'
  | 'fracionamento_saida';

export interface Movimentacao {
  id: string;
  tipo: TipoMovimentacao;

  quantidadeAnterior: number;
  quantidadePosterior: number;
  diferenca: number;

  observacao: string | null;
  criadoEm: string;

  perfume: {
    id: string;
    nome: string;
    marca: string;
    volumeMl: number;
  };

  administrador: {
    nome: string;
  };
}

export interface RespostaMovimentacoes {
  dados: Movimentacao[];

  paginacao: {
    pagina: number;
    limite: number;
    total: number;
    totalPaginas: number;
  };
}

export async function listarMovimentacoes(
  params: URLSearchParams,
  signal?: AbortSignal,
): Promise<RespostaMovimentacoes> {

  const response = await fetch(
    `/api/admin/perfumes/movimentacoes?${params.toString()}`,
    {
      method: 'GET',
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
      'Não foi possível consultar as movimentações.',
    );

  }

  return response.json();
}