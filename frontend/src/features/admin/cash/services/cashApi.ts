import { verificarResposta } from '../../shared/adminHttp';

export const tipoLabels = {
  entrada_venda: 'Venda',
  entrada_manual: 'Entrada manual',
  saida_manual: 'Saída manual',
  estorno_venda: 'Estorno',
};

export const pagamentoLabels = {
  pix: 'Pix',
  dinheiro: 'Dinheiro',
  debito: 'Débito',
  credito: 'Crédito',
  fiado: 'Fiado',
};

export interface MovimentacaoCaixa {
  id: string;
  tipo: keyof typeof tipoLabels;
  descricao: string;
  valor: string;
  formaPagamento: keyof typeof pagamentoLabels;
  criadoEm: string;
  vendaId: string | null;
  administrador: {
    nome: string;
  };
}

export interface RespostaCaixa {
  resumo: {
    entradas: string;
    saidas: string;
    estornos: string;
    saldo: string;
  };

  dados: MovimentacaoCaixa[];

  paginacao: {
    pagina: number;
    limite: number;
    total: number;
    totalPaginas: number;
  };
}

export async function listarCaixa(
  params: URLSearchParams,
  signal?: AbortSignal,
): Promise<RespostaCaixa> {
  const response = await fetch(
    `/api/admin/caixa?${params.toString()}`,
    {
      credentials: 'same-origin',
      cache: 'no-store',
      ...(signal ? { signal } : {}),
    },
  );

  await verificarResposta(
    response,
    'Não foi possível consultar o caixa.',
  );

  return response.json();
}