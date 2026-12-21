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
/* Consulta de vendas */

export const listarVendasSchema = z.strictObject({

  busca: z
    .string()
    .trim()
    .max(100)
    .optional(),

  status: z.enum([
    'registrada',
    'cancelada',
  ]).optional(),

  formaPagamento: z.enum([
    'pix',
    'dinheiro',
    'debito',
    'credito',
    'fiado',
  ]).optional(),

  inicio: z.iso.datetime().optional(),

  fim: z.iso.datetime().optional(),

  pagina: z.coerce
    .number()
    .int()
    .min(1)
    .max(100000)
    .default(1),

  limite: z.coerce
    .number()
    .int()
    .min(1)
    .max(48)
    .default(15),

}).refine(

  (dados) =>
    !dados.inicio ||
    !dados.fim ||
    Date.parse(dados.inicio) < Date.parse(dados.fim),

  {
    message: 'Período inválido.',
  },

);

export type ListarVendasInput = z.infer<
  typeof listarVendasSchema
>;