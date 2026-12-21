import type {
  Perfume,
  PerfumeCategory,
} from '../../../catalog/types/perfume';

import {
  verificarResposta,
} from '../../shared/adminHttp';

const API_URL = '/api/admin/perfumes';


export interface PerfumeAdministrativo extends Perfume {
  codigo: string | null;
  custoUnitario: number | null;
}

export interface CriarPerfumeInput {
  codigo?: string | null;
  nome: string;
  marca: string;
  descricao: string;
  categoria: PerfumeCategory;
  volumeMl: number;
  custoUnitario?: number | null;
  preco: number;
  quantidade: number;
}

export type AtualizarPerfumeInput = Partial<
  Omit<CriarPerfumeInput, 'quantidade'>
>;

type PerfumeApi = Omit<
  PerfumeAdministrativo,
  'imagemUrl'
> & {
  imagemUrl: string | null;
};

/* Adaptar resposta da API */

function adaptarPerfume(
  item: PerfumeApi,
): PerfumeAdministrativo {

  const {
    imagemUrl,
    ...perfume
  } = item;

  return {
    ...perfume,

    ...(imagemUrl
      ? { imagemUrl }
      : {}),
  };

}

/* Consultar perfume administrativo */

export async function buscarPerfumeAdministrativo(
  id: string,
  signal?: AbortSignal,
): Promise<PerfumeAdministrativo | null> {

  const response = await fetch(

    `${API_URL}/${encodeURIComponent(id)}`,

    {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      ...(signal ? { signal } : {}),
    },

  );

  if (response.status === 404) {
    return null;
  }

  await verificarResposta(
    response,
    'Não foi possível consultar o perfume.',
  );

  const perfume: PerfumeApi =
    await response.json();

  return adaptarPerfume(perfume);

}

/* Cadastrar perfume */

export async function criarPerfume(
  dados: CriarPerfumeInput,
): Promise<PerfumeAdministrativo> {

  const response = await fetch(API_URL, {

    method: 'POST',
    credentials: 'same-origin',

    headers: {
      'Content-Type': 'application/json',
    },

    body: JSON.stringify(dados),

  });

  await verificarResposta(
    response,
    'Não foi possível cadastrar o perfume.',
  );

  const resultado: {
    perfume: PerfumeApi;
  } = await response.json();

  return adaptarPerfume(resultado.perfume);

}

/* Atualizar perfume */

export async function atualizarPerfume(
  id: string,
  dados: AtualizarPerfumeInput,
): Promise<PerfumeAdministrativo> {

  const response = await fetch(

    `${API_URL}/${encodeURIComponent(id)}`,

    {
      method: 'PATCH',
      credentials: 'same-origin',

      headers: {
        'Content-Type': 'application/json',
      },

      body: JSON.stringify(dados),
    },

  );

  await verificarResposta(
    response,
    'Não foi possível atualizar o perfume.',
  );

  const resultado: {
    perfume: PerfumeApi;
  } = await response.json();

  return adaptarPerfume(resultado.perfume);

}

/* Arquivar perfume */

export async function excluirPerfume(
  id: string,
): Promise<void> {

  const response = await fetch(

    `${API_URL}/${encodeURIComponent(id)}`,

    {
      method: 'DELETE',
      credentials: 'same-origin',
    },

  );

  await verificarResposta(
    response,
    'Não foi possível arquivar o perfume.',
  );

}

/* Enviar fotografia */

export async function enviarImagemPerfume(
  id: string,
  arquivo: File,
): Promise<string> {

  const formData = new FormData();

  formData.append('imagem', arquivo);

  const response = await fetch(

    `${API_URL}/${encodeURIComponent(id)}/imagem`,

    {
      method: 'POST',
      credentials: 'same-origin',
      body: formData,
    },

  );

  await verificarResposta(
    response,
    'Não foi possível enviar a fotografia.',
  );

  const resultado: {
    imagemUrl: string;
  } = await response.json();

  return resultado.imagemUrl;

}

/* Atualizar destaque */

export async function atualizarDestaquePerfume(
  id: string,
  destaque: boolean,
): Promise<void> {

  const response = await fetch(

    `${API_URL}/${encodeURIComponent(id)}/destaque`,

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

  await verificarResposta(
    response,
    'Não foi possível atualizar o destaque.',
  );

}