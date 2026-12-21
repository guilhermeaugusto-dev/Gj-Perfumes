import { z } from 'zod';

/* Validação de valores monetários */

const valorMonetarioSchema = z
  .number()
  .nonnegative()
  .max(99999999.99)
  .multipleOf(0.01);

/* Validação dos itens */

const itemVendaSchema = z.strictObject({

  perfumeId: z.uuid(),

  quantidade: z
    .number()
    .int()
    .positive()
    .max(10000),

  precoEsperado: valorMonetarioSchema,

});

/* Registro de venda */

export const registrarVendaSchema = z.strictObject({

  chaveOperacao: z.uuid(),

  clienteNome: z
    .string()
    .trim()
    .max(150)
    .nullable()
    .optional(),

  formaPagamento: z.enum([
    'pix',
    'dinheiro',
    'debito',
    'credito',
  ]),

  desconto: valorMonetarioSchema.default(0),

  itens: z
    .array(itemVendaSchema)
    .min(1, 'Adicione pelo menos um perfume.')
    .max(50),

}).refine(

  (dados) =>
    new Set(
      dados.itens.map((item) => item.perfumeId),
    ).size === dados.itens.length,

  {
    message: 'Não informe o mesmo perfume mais de uma vez.',
    path: ['itens'],
  },

);

export type RegistrarVendaInput = z.infer<
  typeof registrarVendaSchema
>;

export const buscarProdutosVendaSchema = z.strictObject({
  busca: z.string().trim().max(100).default(''),
});

export type BuscarProdutosVendaInput = z.infer<
  typeof buscarProdutosVendaSchema
>;