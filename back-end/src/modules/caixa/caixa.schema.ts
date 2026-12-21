import { z } from 'zod';

export const listarCaixaSchema = z.strictObject({
  inicio: z.iso.datetime({ offset: true }).optional(),
  fim: z.iso.datetime({ offset: true }).optional(),

  tipo: z.enum([
    'entrada_venda',
    'entrada_manual',
    'saida_manual',
    'estorno_venda',
  ]).optional(),

  formaPagamento: z.enum([
    'pix',
    'dinheiro',
    'debito',
    'credito',
  ]).optional(),

  pagina: z.coerce.number().int().min(1).max(100000).default(1),
  limite: z.coerce.number().int().min(1).max(50).default(15),

}).refine(
  ({ inicio, fim }) =>
    !inicio || !fim || new Date(inicio) < new Date(fim),
  {
    message: 'Período inválido.',
    path: ['fim'],
  },
);

export type ListarCaixaInput = z.infer<
  typeof listarCaixaSchema
>;