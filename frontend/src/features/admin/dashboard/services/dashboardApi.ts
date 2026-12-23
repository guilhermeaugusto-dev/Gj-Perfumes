import {
  verificarResposta,
} from '../../shared/adminHttp';

/* Tipos de estoque */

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

/* Tipos financeiros */

export interface ResumoFinanceiro {
  totalVendas: number;
  vendasSemCusto: number;
  faturamento: string;
  custoTotal: string | null;
  lucroBruto: string | null;
  margemBruta: string | null;
}

/* Consultar resumo de estoque */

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

/* Consultar resumo financeiro */

export async function buscarResumoFinanceiro(
  inicio: string,
  fim: string,
  signal?: AbortSignal,
): Promise<ResumoFinanceiro> {

  const params = new URLSearchParams({
    inicio,
    fim,
  });

  const response = await fetch(
    `/api/admin/vendas/resumo-financeiro?${params.toString()}`,

    {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',

      ...(signal ? { signal } : {}),
    },
  );

  await verificarResposta(
    response,
    'Não foi possível carregar o resumo financeiro.',
  );

  return response.json();
}