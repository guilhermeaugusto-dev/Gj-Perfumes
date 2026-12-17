import type {
  Perfume,
  PerfumeStatus,
} from '../types/perfume';

export function getPerfumeStatus(
  perfume: Perfume
): PerfumeStatus {
  return perfume.quantidade > 0
    ? 'disponivel'
    : 'esgotado';
}