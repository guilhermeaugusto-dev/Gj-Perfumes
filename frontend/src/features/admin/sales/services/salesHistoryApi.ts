import { verificarResposta } from '../../shared/adminHttp';

import type { FormaPagamentoVenda } from './salesApi';

import type {
  StatusConta,
} from '../../receivables/services/receivablesApi';

import type {
  PacotePlanilhaVendas,
} from './salesSpreadsheet';

const API_URL = '/api/admin/vendas';

/* Resumo da venda */

export interface VendaResumo {
  id: string;
  chaveOperacao: string;
  clienteNome: string | null;

  formaPagamento: FormaPagamentoVenda;
  status: 'registrada' | 'cancelada';

  totalBruto: string;
  desconto: string;
  total: string;

  vendidoEm: string;
  canceladoEm: string | null;

  totalItens: number;

  administrador: {
    nome: string;
  };
}

/* Detalhes da venda */

export interface VendaDetalhes extends VendaResumo {
  entradaCaixa: boolean;
  estornadoEm: string | null;
custoTotal: string | null;
lucroBruto: string | null;
margemBruta: string | null;
  contaReceber: {
    id: string;
    valorRecebido: string;
    status: StatusConta;
  } | null;

  itens: {
    id: string;
    perfumeId: string;
    nomePerfume: string;
    marcaPerfume: string;
    volumeMl: number;
    quantidade: number;
    precoUnitario: string;
    custoUnitario: string | null;
    subtotal: string;
  }[];
}

interface RespostaVendas {
  dados: VendaResumo[];

  paginacao: {
    pagina: number;
    limite: number;
    total: number;
    totalPaginas: number;
  };
}

export interface ErroImportacaoPlanilha {
  linha: number;
  codigo?: string;
  mensagem: string;
}

export interface PreviaImportacaoPlanilha {
  arquivoHash: string;
  linhas: PacotePlanilhaVendas['linhas'];
  linhasValidas: number;
  linhasComErro: number;
  repetidas: number;
  totalVendas: string;
  erros: ErroImportacaoPlanilha[];
}

export interface ResultadoImportacaoPlanilha {
  importadas: number;
  repetidas: number;
  linhasComErro: number;
  erros: ErroImportacaoPlanilha[];
}

export type FormaPagamentoPadraoImportacao =
  | 'pix'
  | 'dinheiro'
  | 'debito'
  | 'credito';

/* Cancelamento */

export interface CancelarVendaInput {
  confirmarDevolucaoRecebimentos?: boolean;
  valorDevolucaoConfirmado?: string;
}

export const pagamentoLabels = {
  pix: 'Pix',
  dinheiro: 'Dinheiro',
  debito: 'Débito',
  credito: 'Crédito',
  fiado: 'Fiado',
};

/* Listar vendas */

export async function listarVendas(
  params: URLSearchParams,
  signal?: AbortSignal,
): Promise<RespostaVendas> {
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
    'Não foi possível consultar as vendas.',
  );

  return response.json();
}

export async function analisarImportacaoVendas(
  pacote: PacotePlanilhaVendas,
): Promise<PreviaImportacaoPlanilha> {
  const response = await fetch(`${API_URL}/importacao/preview`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(pacote),
  });

  await verificarResposta(
    response,
    'Não foi possível analisar a planilha.',
  );

  return response.json();
}

export async function importarPlanilhaVendas(
  pacote: PacotePlanilhaVendas,
): Promise<ResultadoImportacaoPlanilha> {
  const response = await fetch(`${API_URL}/importacao`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(pacote),
  });

  await verificarResposta(
    response,
    'Não foi possível importar as vendas.',
  );

  return response.json();
}

export async function exportarPlanilhaVendas(
  params: URLSearchParams,
): Promise<Blob> {
  const response = await fetch(
    `${API_URL}/exportar?${params.toString()}`,
    {
      credentials: 'same-origin',
      cache: 'no-store',
    },
  );

  await verificarResposta(
    response,
    'Não foi possível exportar a planilha.',
  );

  return response.blob();
}

/* Consultar detalhes */

export async function buscarVendaPorId(
  id: string,
  signal?: AbortSignal,
): Promise<VendaDetalhes | null> {
  const response = await fetch(
    `${API_URL}/${encodeURIComponent(id)}`,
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
    'Não foi possível consultar a venda.',
  );

  return response.json();
}

/* Cancelar venda */

export async function cancelarVenda(
  id: string,
  dados: CancelarVendaInput = {},
): Promise<{
  message: string;
  canceladoEm: string | null;
  repetida: boolean;
}> {
  const response = await fetch(
    `${API_URL}/${encodeURIComponent(id)}/cancelar`,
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
    'Não foi possível cancelar a venda.',
  );

  return response.json();
}