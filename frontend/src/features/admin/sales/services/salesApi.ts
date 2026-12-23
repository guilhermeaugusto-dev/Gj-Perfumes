import {
  verificarResposta,
} from '../../shared/adminHttp';

const API_URL = '/api/admin/vendas';

export type FormaPagamentoVenda =
  | 'pix'
  | 'dinheiro'
  | 'debito'
  | 'credito'
  | 'fiado';
  export type FormaPagamentoEntrada = Exclude<
  FormaPagamentoVenda,
  'fiado'
>;

export interface ProdutoVenda {
  id: string;
  codigo: string | null;
  nome: string;
  marca: string;
  volumeMl: number;
  preco: number;
  quantidade: number;
}

export interface RegistrarVendaInput {
  chaveOperacao: string;
  clienteNome: string | null;
  vencimentosParcelas?: string[];

  formaPagamento: FormaPagamentoVenda;

  vencimento?: string;
  valorEntrada?: number;
  formaPagamentoEntrada?: FormaPagamentoEntrada;
  quantidadeParcelas?: number;

  desconto: number;

  itens: {
    perfumeId: string;
    quantidade: number;
    precoEsperado: number;
  }[];
}

export interface RespostaVenda {
  message: string;
  repetida: boolean;

  venda: {
    id: string;
    total: string;
    status: 'registrada' | 'cancelada';
  };
}

interface RespostaProdutos {
  dados: ProdutoVenda[];
  temMais: boolean;
}
export class VendaApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);

    this.name = 'VendaApiError';
    this.status = status;
  }
}

/* Buscar produtos */

export async function buscarProdutosVenda(
  busca: string,
  signal?: AbortSignal,
): Promise<RespostaProdutos> {

  const params = new URLSearchParams({
    busca: busca.trim(),
  });

  const response = await fetch(

    `${API_URL}/produtos?${params.toString()}`,

    {
      credentials: 'same-origin',
      cache: 'no-store',
      ...(signal ? { signal } : {}),
    },

  );

  await verificarResposta(
    response,
    'Não foi possível consultar os produtos.',
  );

  return response.json();

}

/* Registrar venda */

export async function registrarVenda(
  dados: RegistrarVendaInput,
): Promise<RespostaVenda> {

  const response = await fetch(API_URL, {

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
      'Não foi possível registrar a venda.',
    );

  } catch (error) {

    throw new VendaApiError(

      error instanceof Error
        ? error.message
        : 'Erro ao registrar venda.',

      response.status,

    );

  }

  return response.json();

}