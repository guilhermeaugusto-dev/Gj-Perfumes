import type {
  Perfume,
  PerfumeStatus,
} from '../types/perfume';

export function getPerfumeStatus(
  perfume: Perfume
): PerfumeStatus {
  if (perfume.quantidade > 0) {
    return 'disponivel';
  }

  if (perfume.quantidadePrevista > 0) {
    return 'em_breve';
  }

  return 'esgotado';
}