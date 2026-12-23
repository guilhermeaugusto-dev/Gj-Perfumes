import { verificarResposta } from '../../shared/adminHttp';

const API_URL = '/api/admin/recebimentos';

/* Tipos */

export type StatusConta =
  | 'pendente'
  | 'parcial'
  | 'quitada'
  | 'cancelada';

export type FormaPagamentoRecebimento =
  | 'pix'
  | 'dinheiro'
  | 'debito'
  | 'credito';

interface Paginacao {
  pagina: number;
  limite: number;
  total: number;
  totalPaginas: number;
}

export interface ContaReceber {
  id: string;
  vendaId: string;

  valorOriginal: string;
  valorEntrada: string;
  valorRecebido: string;
  saldoDevedor: string;

  vencimento: string;
  proximoVencimento: string | null;
  quantidadeParcelas: number;

  status: StatusConta;
  vencida: boolean;
  criadoEm: string;

  venda: {
    clienteNome: string | null;
    vendidoEm: string;
  };
}

export interface ParcelaContaReceber {
  id: string;
  numero: number;

  valorOriginal: string;
  valorRecebido: string;
  saldoDevedor: string;

  vencimento: string;
  vencida: boolean;
  status: StatusConta;
}
export interface Recebimento {
  id: string;
  valor: string;
  formaPagamento: FormaPagamentoRecebimento;
  criadoEm: string;

  estornadoEm: string | null;

  parcelaId: string | null;

  parcela: {
    numero: number;
  } | null;

  administrador: {
    nome: string;
  };
}

export interface RespostaContas {
  resumo: {
    totalRecebido: string;
    totalPendente: string;
    totalVencido: string;
  };

  dados: ContaReceber[];
  paginacao: Paginacao;
}

export interface ContaDetalhes {
  conta: ContaReceber;
  parcelas: ParcelaContaReceber[];

  recebimentos: {
    dados: Recebimento[];
    paginacao: Paginacao;
  };
}

export interface RegistrarRecebimentoInput {
  chaveOperacao: string;
  parcelaId: string;
  valor: number;
  formaPagamento: FormaPagamentoRecebimento;
}

/* Listar contas */

export async function listarContas(
  params: URLSearchParams,
  signal?: AbortSignal,
): Promise<RespostaContas> {
  const response = await fetch(
    `${API_URL}?${params.toString()}`,
    {
      credentials: 'same-origin',
      cache: 'no-store',
      ...(signal ? { signal } : {}),
    },
  );

  await verificarResposta(
    response,
    'Não foi possível consultar as contas.',
  );

  return response.json();
}

/* Consultar conta individual */

export async function buscarContaPorId(
  id: string,
  pagina = 1,
  limite = 15,
  signal?: AbortSignal,
): Promise<ContaDetalhes | null> {
  const params = new URLSearchParams({
    pagina: String(pagina),
    limite: String(limite),
  });

  const response = await fetch(
    `${API_URL}/${encodeURIComponent(id)}?${params}`,
    {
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
    'Não foi possível consultar a conta.',
  );

  return response.json();
}

/* Erro de recebimento */

export class RecebimentoApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);

    this.name = 'RecebimentoApiError';
    this.status = status;
  }
}

/* Registrar pagamento */

export async function registrarRecebimento(
  contaId: string,
  dados: RegistrarRecebimentoInput,
): Promise<{
  id: string;
  repetida: boolean;
  message: string;
}> {
  const response = await fetch(
    `${API_URL}/${encodeURIComponent(contaId)}/pagamentos`,
    {
      method: 'POST',
      credentials: 'same-origin',

      headers: {
        'Content-Type': 'application/json',
      },

      body: JSON.stringify(dados),
    },
  );

  try {
    await verificarResposta(
      response,
      'Não foi possível registrar o pagamento.',
    );
  } catch (error) {
    throw new RecebimentoApiError(
      error instanceof Error
        ? error.message
        : 'Erro ao registrar pagamento.',
      response.status,
    );
  }

  return response.json();
}
export async function alterarVencimentoParcela(
  contaId: string,
  parcelaId: string,
  vencimento: string,
): Promise<{
  message: string;
  vencimento: string;
  proximoVencimento: string | null;
}> {
  const response = await fetch(
    `${API_URL}/${encodeURIComponent(contaId)}/parcelas/${encodeURIComponent(parcelaId)}/vencimento`,
    {
      method: 'PATCH',
      credentials: 'same-origin',

      headers: {
        'Content-Type': 'application/json',
      },

      body: JSON.stringify({ vencimento }),
    },
  );

  await verificarResposta(
    response,
    'Não foi possível alterar o vencimento.',
  );

  return response.json();
}
export async function estornarRecebimento(
  contaId: string,
  recebimentoId: string,
): Promise<{
  id: string;
  message: string;
  estornadoEm: string;
  repetida: boolean;
}> {
  const response = await fetch(
    `${API_URL}/${encodeURIComponent(contaId)}/pagamentos/${encodeURIComponent(recebimentoId)}/estorno`,
    {
      method: 'POST',
      credentials: 'same-origin',
    },
  );

  await verificarResposta(
    response,
    'Não foi possível estornar o recebimento.',
  );

  return response.json();
}