import {
  verificarResposta,
} from '../../shared/adminHttp';

const API_URL = '/api/admin/perfumes';

export interface EstoqueAtualizado {
  id: string;
  quantidade: number;
}

/* Conflito de estoque */

export class ConflitoEstoqueError extends Error {

  readonly quantidadeAtual: number;

  constructor(quantidadeAtual: number) {

    super(
      'O estoque foi alterado por outro processo.',
    );

    this.name = 'ConflitoEstoqueError';

    this.quantidadeAtual = quantidadeAtual;

  }

}

/* Atualizar estoque */

export async function atualizarEstoque(
  id: string,
  quantidadeAnterior: number,
  quantidade: number,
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

    },

  );

  if (response.status === 409) {

    const resultado = await response
      .json()
      .catch(() => null);

    if (
      typeof resultado?.quantidadeAtual === 'number' &&
      Number.isInteger(resultado.quantidadeAtual) &&
      resultado.quantidadeAtual >= 0
    ) {

      throw new ConflitoEstoqueError(
        resultado.quantidadeAtual,
      );

    }

    throw new Error(
      'O estoque foi alterado. Atualize os dados.',
    );

  }

  await verificarResposta(
    response,
    'Não foi possível atualizar o estoque.',
  );

  const resultado: {
    perfume: EstoqueAtualizado;
  } = await response.json();

  return resultado.perfume;

}