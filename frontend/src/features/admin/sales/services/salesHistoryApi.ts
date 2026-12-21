import {
  verificarResposta,
} from '../../shared/adminHttp';

import type {
  FormaPagamentoVenda,
} from './salesApi';

export interface VendaResumo {
  id: string;
  chaveOperacao: string;
  clienteNome: string | null;

  formaPagamento: FormaPagamentoVenda | 'fiado';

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

export interface VendaDetalhes extends VendaResumo {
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

    `/api/admin/vendas?${params.toString()}`,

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

/* Consultar detalhes */

export async function buscarVendaPorId(
  id: string,
  signal?: AbortSignal,
): Promise<VendaDetalhes | null> {

  const response = await fetch(

    `/api/admin/vendas/${encodeURIComponent(id)}`,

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
export async function cancelarVenda(
  id: string,
): Promise<{
  canceladoEm: string | null;
  repetida: boolean;
}> {
  const response = await fetch(
    `/api/admin/vendas/${encodeURIComponent(id)}/cancelar`,
    {
      method: 'PATCH',
      credentials: 'same-origin',
    },
  );

  await verificarResposta(
    response,
    'Não foi possível cancelar a venda.',
  );

  return response.json();
}