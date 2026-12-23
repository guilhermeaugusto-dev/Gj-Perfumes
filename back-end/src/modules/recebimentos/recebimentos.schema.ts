import { z } from 'zod';

/* Paginação */

export const paginacaoRecebimentosSchema = z.strictObject({
  pagina: z.coerce.number().int().min(1).max(100000).default(1),
  limite: z.coerce.number().int().min(1).max(50).default(15),
});

/* Listar contas */

export const listarContasSchema =
  paginacaoRecebimentosSchema.extend({
    busca: z.string().trim().max(150).optional(),

    status: z.enum([
      'todas',
      'abertas',
      'pendente',
      'parcial',
      'quitada',
      'cancelada',
      'vencidas',
    ]).default('abertas'),
  });

export type ListarContasInput = z.infer<
  typeof listarContasSchema
>;

/* Registrar recebimento */

export const registrarRecebimentoSchema = z.strictObject({
  chaveOperacao: z.uuid(),

  parcelaId: z.uuid(),

  valor: z.number()
    .positive()
    .max(99999999.99)
    .multipleOf(0.01),

  formaPagamento: z.enum([
    'pix',
    'dinheiro',
    'debito',
    'credito',
  ]),
});

export type RegistrarRecebimentoInput = z.infer<
  typeof registrarRecebimentoSchema
>;
export const alterarVencimentoSchema = z.strictObject({
  vencimento: z.iso.date(),
});

export type AlterarVencimentoInput = z.infer<
  typeof alterarVencimentoSchema
>;