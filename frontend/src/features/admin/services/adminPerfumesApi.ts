import type {
  Perfume,
  PerfumeCategory,
} from '../../catalog/types/perfume';

export interface CriarPerfumeInput {
  nome: string;
  marca: string;
  descricao: string;
  categoria: PerfumeCategory;
  volumeMl: number;
  preco: number;
  quantidade: number;
}

type PerfumeApi = Omit<Perfume, 'imagemUrl'> & {
  imagemUrl: string | null;
};

const API_URL = '/api/admin/perfumes';

/* Cadastrar perfume */

export async function criarPerfume(
  dados: CriarPerfumeInput
): Promise<Perfume> {

  const response = await fetch(API_URL, {
    method: 'POST',

    credentials: 'same-origin',

    headers: {
      'Content-Type': 'application/json',
    },

    body: JSON.stringify(dados),
  });

  if (response.status === 401) {
    throw new Error(
      'Sua sessão expirou. Entre novamente.'
    );
  }

  if (response.status === 403) {
    throw new Error(
      'Você não tem permissão para realizar esta operação.'
    );
  }

  if (!response.ok) {
    const resultado = await response
      .json()
      .catch(() => null);

    throw new Error(
      resultado?.message ||
        'Não foi possível cadastrar o perfume.'
    );
  }

  const resultado: {
    perfume: PerfumeApi;
  } = await response.json();

  const { imagemUrl, ...perfume } =
    resultado.perfume;

  return {
    ...perfume,
    ...(imagemUrl !== null ? { imagemUrl } : {}),
  };
}
export interface AlertaEstoque {
  id: string;
  nome: string;
  marca: string;
  volumeMl: number;
  quantidade: number;
}

export interface ResumoDashboard {
  totalPerfumes: number;
  totalEstoque: number;
  disponiveis: number;
  esgotados: number;
  totalAlertas: number;
  limiteEstoqueBaixo: number;
  alertas: AlertaEstoque[];
}

/* Consultar dashboard */

export async function buscarResumoDashboard(
  signal?: AbortSignal
): Promise<ResumoDashboard> {

  const response = await fetch(
    `${API_URL}/resumo`,
    {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      signal,
    }
  );

  if (response.status === 401) {
    throw new Error(
      'Sua sessão expirou. Entre novamente.'
    );
  }

  if (!response.ok) {
    throw new Error(
      'Não foi possível carregar o dashboard.'
    );
  }

  return response.json();
}export type AtualizarPerfumeInput = Partial<
  Omit<CriarPerfumeInput, 'quantidade'>
>;



export async function atualizarPerfume(
  id: string,
  dados: AtualizarPerfumeInput
): Promise<Perfume> {

  const response = await fetch(
    `${API_URL}/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',

      credentials: 'same-origin',

      headers: {
        'Content-Type': 'application/json',
      },

      body: JSON.stringify(dados),
    }
  );

  if (response.status === 401) {

    throw new Error(
      'Sua sessão expirou. Entre novamente.'
    );

  }

  if (response.status === 403) {

    throw new Error(
      'Você não tem permissão para realizar esta operação.'
    );

  }

  if (response.status === 404) {

    throw new Error(
      'Perfume não encontrado.'
    );

  }

  if (!response.ok) {

    const resultado = await response
      .json()
      .catch(() => null);

    throw new Error(
      resultado?.message ||
        'Não foi possível atualizar o perfume.'
    );

  }

  const resultado: {
    perfume: PerfumeApi;
  } = await response.json();

  const { imagemUrl, ...perfume } =
    resultado.perfume;

  return {
    ...perfume,
    ...(imagemUrl !== null ? { imagemUrl } : {}),
  };
}
/* Excluir perfume */

export async function excluirPerfume(
  id: string
): Promise<void> {

  const response = await fetch(
    `${API_URL}/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',

      credentials: 'same-origin',
    }
  );

  if (response.status === 401) {

    throw new Error(
      'Sua sessão expirou. Entre novamente.'
    );

  }

  if (response.status === 403) {

    throw new Error(
      'Você não tem permissão para excluir perfumes.'
    );

  }

  if (response.status === 404) {

    throw new Error(
      'O perfume não foi encontrado.'
    );

  }

  if (!response.ok) {

    throw new Error(
      'Não foi possível excluir o perfume.'
    );

  }
}export interface EstoqueAtualizado {
  id: string;
  quantidade: number;
}

/* Erro de concorrência */

export class ConflitoEstoqueError extends Error {

  readonly quantidadeAtual: number;

  constructor(quantidadeAtual: number) {

    super(
      'O estoque foi alterado por outro processo.'
    );

    this.name = 'ConflitoEstoqueError';

    this.quantidadeAtual = quantidadeAtual;

  }

}


export async function atualizarEstoque(
  id: string,
  quantidadeAnterior: number,
  quantidade: number
): Promise<EstoqueAtualizado> {

  const response = await fetch(
    `${API_URL}/${encodeURIComponent(id)}/estoque`,
    {
      method: 'PATCH',

      credentials: 'same-origin',

      headers: {
        'Content-Type': 'application/json',
      },

      body: JSON.stringify({
        quantidadeAnterior,
        quantidade,
      }),

    }
  );

  if (response.status === 401) {

    throw new Error(
      'Sua sessão expirou. Entre novamente.'
    );

  }

  if (response.status === 409) {

    const resultado = await response.json();

    throw new ConflitoEstoqueError(
      resultado.quantidadeAtual
    );

  }

  if (!response.ok) {

    const resultado = await response
      .json()
      .catch(() => null);

    throw new Error(
      resultado?.message ||
        'Não foi possível atualizar o estoque.'
    );

  }

  const resultado: {
    perfume: EstoqueAtualizado;
  } = await response.json();

  return resultado.perfume;

}
export async function enviarImagemPerfume(
  id: string,
  arquivo: File,
): Promise<string> {

  const formData = new FormData();

  formData.append('imagem', arquivo);

  const response = await fetch(
    `/api/admin/perfumes/${encodeURIComponent(id)}/imagem`,
    {
      method: 'POST',
      credentials: 'same-origin',
      body: formData,
    },
  );

  if (response.status === 401) {
    throw new Error(
      'Sua sessão expirou. Entre novamente.',
    );
  }

  if (!response.ok) {

    const erro = await response.json().catch(
      () => null,
    );

    throw new Error(
      erro?.message ||
      'Não foi possível enviar a fotografia.',
    );
  }

  const resultado = await response.json();

  return resultado.imagemUrl;
}
export async function atualizarDestaquePerfume(
  id: string,
  destaque: boolean,
): Promise<void> {

  const response = await fetch(
    `/api/admin/perfumes/${encodeURIComponent(id)}/destaque`,
    {
      method: 'PATCH',

      credentials: 'same-origin',

      headers: {
        'Content-Type': 'application/json',
      },

      body: JSON.stringify({
        destaque,
      }),

    },
  );

  if (response.status === 401) {

    throw new Error(
      'Sua sessão expirou. Entre novamente.',
    );

  }

  if (!response.ok) {

    const erro = await response.json().catch(
      () => null,
    );

    throw new Error(
      erro?.message ||
      'Não foi possível atualizar o destaque.',
    );

  }
}