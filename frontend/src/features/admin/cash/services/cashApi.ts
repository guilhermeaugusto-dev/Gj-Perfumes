import { verificarResposta } from '../../shared/adminHttp';

export const tipoLabels = {
  entrada_venda: 'Venda',
  entrada_manual: 'Entrada manual',
  saida_manual: 'Saída manual',
  estorno_venda: 'Estorno de venda',
  recebimento_fiado: 'Recebimento de fiado',
  estorno_recebimento: 'Estorno de recebimento',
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
export async function registrarEstorno(
  vendaId: string,
): Promise<{ estornadoEm: string }> {
  const response = await fetch(
    `/api/admin/caixa/vendas/${encodeURIComponent(vendaId)}/estorno`,
    {
      method: 'POST',
      credentials: 'same-origin',
    },
  );

  await verificarResposta(
    response,
    'Não foi possível registrar o estorno.',
  );

  return response.json();
}
export interface CriarMovimentacaoInput {
  chaveOperacao: string;
  tipo: 'entrada_manual' | 'saida_manual';
  descricao: string;
  valor: string;
  formaPagamento: 'pix' | 'dinheiro' | 'debito' | 'credito';
}

export class MovimentacaoApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);

    this.name = 'MovimentacaoApiError';
    this.status = status;
  }
}
export async function criarMovimentacao(
  dados: CriarMovimentacaoInput,
): Promise<{ id: string; repetida: boolean }> {
  const response = await fetch('/api/admin/caixa', {
    method: 'POST',
    credentials: 'same-origin',

    headers: {
      'Content-Type': 'application/json',
    },

    body: JSON.stringify(dados),
  });

  try {
    await verificarResposta(
      response,
      'Não foi possível registrar a movimentação.',
    );
  } catch (error) {
    throw new MovimentacaoApiError(
      error instanceof Error
        ? error.message
        : 'Erro ao registrar movimentação.',
      response.status,
    );
  }

  return response.json();
}