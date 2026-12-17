export type PerfumeCategory =
  | 'masculino'
  | 'feminino';

export type PerfumeStatus =
  | 'disponivel'
  | 'esgotado'
  | 'em_breve';

export interface Perfume {
  id: string;
  nome: string;
  marca: string;
  descricao: string;
  categoria: PerfumeCategory;
  volumeMl: number;
  preco: number;
  quantidade: number;
  quantidadePrevista: number;
  imagemUrl?: string;
  destaque: boolean;
}