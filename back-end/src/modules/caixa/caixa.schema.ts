import { z } from 'zod';

export const listarCaixaSchema = z.strictObject({
  inicio: z.iso.datetime({ offset: true }).optional(),
  fim: z.iso.datetime({ offset: true }).optional(),

  tipo: z.enum([
    'entrada_venda',
    'entrada_manual',
    'saida_manual',
    'estorno_venda',
     'recebimento_fiado',
  'estorno_recebimento'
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
export const criarMovimentacaoSchema = z.strictObject({
  chaveOperacao: z.uuid(),

  tipo: z.enum([
    'entrada_manual',
    'saida_manual',
  ]),

  descricao: z.string().trim().min(1).max(250),

  valor: z.string()
    .trim()
    .regex(/^\d{1,16}(?:[.,]\d{1,2})?$/)
    .refine((valor) => /[1-9]/.test(valor), {
      message: 'O valor deve ser maior que zero.',
    })
    .transform((valor) => valor.replace(',', '.')),

  formaPagamento: z.enum([
    'pix',
    'dinheiro',
    'debito',
    'credito',
  ]),
});

export type CriarMovimentacaoInput = z.infer<
  typeof criarMovimentacaoSchema
>;