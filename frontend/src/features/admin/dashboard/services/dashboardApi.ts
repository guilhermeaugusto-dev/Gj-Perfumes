import {
  verificarResposta,
} from '../../shared/adminHttp';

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

export async function buscarResumoDashboard(
  signal?: AbortSignal,
): Promise<ResumoDashboard> {

  const response = await fetch(

    '/api/admin/perfumes/resumo',

    {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',

      ...(signal ? { signal } : {}),
    },

  );

  await verificarResposta(
    response,
    'Não foi possível carregar o dashboard.',
  );

  return response.json();

}