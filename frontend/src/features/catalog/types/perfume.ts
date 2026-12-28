export type PerfumeCategory = 'masculino' | 'feminino';

export type PerfumeStatus = 'disponivel' | 'esgotado';

export type CondicaoDesconto =
  | 'pix'
  | 'credito_1x'
  | 'dinheiro';

export interface Perfume {
  id: string;
  nome: string;
  marca: string;
  descricao: string;
  categoria: PerfumeCategory;
  volumeMl: number;
  preco: number;
  precoPromocional: number | null;
  quantidade: number;
  imagemUrl?: string;
  imagensUrl?: string[];
  destaque: boolean;
  promocaoDestaque: boolean;
  condicoesDesconto: CondicaoDesconto[];
}