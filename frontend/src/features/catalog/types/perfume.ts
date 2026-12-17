export type PerfumeCategory = 'masculino' | 'feminino';

export type PerfumeStatus = 'disponivel' | 'esgotado';

export interface Perfume {
  id: string;
  nome: string;
  marca: string;
  descricao: string;
  categoria: PerfumeCategory;
  volumeMl: number;
  preco: number;
  quantidade: number;
  imagemUrl?: string;
  destaque: boolean;
}