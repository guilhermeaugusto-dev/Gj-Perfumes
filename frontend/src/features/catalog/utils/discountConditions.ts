import type { CondicaoDesconto } from '../types/perfume';

const ROTULOS_CONDICOES: Record<CondicaoDesconto, string> = {
  pix: 'PIX',
  credito_1x: 'crédito em 1x',
  dinheiro: 'dinheiro',
};

export function formatarCondicoesDesconto(
  condicoes: CondicaoDesconto[],
): string {
  return condicoes
    .map((condicao) => ROTULOS_CONDICOES[condicao])
    .join(' ou ');
}
