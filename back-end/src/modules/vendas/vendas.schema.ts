import { z } from 'zod';

const valorMonetarioSchema = z
  .number()
  .nonnegative()
  .max(99999999.99)
  .multipleOf(0.01);

const formaPagamentoSchema = z.enum([
  'pix',
  'dinheiro',
  'debito',
  'credito',
  'fiado',
]);

/* Itens da venda */

const itemVendaSchema = z.strictObject({
  perfumeId: z.uuid(),
  quantidade: z.number().int().positive().max(10000),
  precoEsperado: valorMonetarioSchema,
});

/* Registro de venda */

export const registrarVendaSchema = z.strictObject({
  chaveOperacao: z.uuid(),

  clienteNome: z.string().trim().max(150).nullable().optional(),

  formaPagamento: formaPagamentoSchema,

  valorEntrada: valorMonetarioSchema.default(0),

  formaPagamentoEntrada: z.enum([
    'pix',
    'dinheiro',
    'debito',
    'credito',
  ]).optional(),

  quantidadeParcelas: z.number()
    .int()
    .min(1)
    .max(12)
    .optional(),

  vencimento: z.iso.date().optional(),

  vencimentosParcelas: z
    .array(z.iso.date())
    .min(1)
    .max(12)
    .optional(),

  desconto: valorMonetarioSchema.default(0),

  itens: z.array(itemVendaSchema)
    .min(1, 'Adicione pelo menos um perfume.')
    .max(50),
})

/* Impedir perfumes duplicados */

.refine(
  (dados) =>
    new Set(dados.itens.map((item) => item.perfumeId)).size ===
    dados.itens.length,
  {
    message: 'Não informe o mesmo perfume mais de uma vez.',
    path: ['itens'],
  },
)

/* Exigir cliente nas vendas a prazo */

.refine(
  (dados) =>
    dados.formaPagamento !== 'fiado' ||
    Boolean(dados.clienteNome),
  {
    message: 'Informe o cliente da venda a prazo.',
    path: ['clienteNome'],
  },
)

/* Validar primeiro vencimento */

.refine(
  (dados) =>
    dados.formaPagamento === 'fiado'
      ? Boolean(dados.vencimento)
      : dados.vencimento === undefined,
  {
    message: 'Informe o vencimento somente para vendas a prazo.',
    path: ['vencimento'],
  },
)

/* Validar entrada */

.refine(
  (dados) =>
    dados.formaPagamento === 'fiado'
      ? (dados.valorEntrada > 0) ===
        Boolean(dados.formaPagamentoEntrada)
      : dados.valorEntrada === 0 &&
        dados.formaPagamentoEntrada === undefined,
  {
    message: 'Confira o valor e a forma de pagamento da entrada.',
    path: ['valorEntrada'],
  },
)

/* Validar quantidade de parcelas */

.refine(
  (dados) =>
    dados.formaPagamento === 'fiado' ||
    dados.quantidadeParcelas === undefined,
  {
    message: 'O parcelamento a prazo é exclusivo para vendas a fiado.',
    path: ['quantidadeParcelas'],
  },
)

/* Validar vencimentos personalizados */

.refine(
  (dados) => {
    const datas = dados.vencimentosParcelas;

    if (!datas) return true;

    return (
      dados.formaPagamento === 'fiado' &&
      datas.length === (dados.quantidadeParcelas ?? 1) &&
      datas[0] === dados.vencimento &&
      datas.every((data, indice) =>
        indice === 0 ||
        data > (datas[indice - 1] ?? ''),
      )
    );
  },
  {
    message: 'Confira a quantidade e a ordem dos vencimentos.',
    path: ['vencimentosParcelas'],
  },
);

export type RegistrarVendaInput = z.infer<
  typeof registrarVendaSchema
>;

/* Buscar produtos */

export const buscarProdutosVendaSchema = z.strictObject({
  busca: z.string().trim().max(100).default(''),
});

export type BuscarProdutosVendaInput = z.infer<
  typeof buscarProdutosVendaSchema
>;

/* Consulta de vendas */

export const listarVendasSchema = z.strictObject({
  busca: z.string().trim().max(100).optional(),

  status: z.enum([
    'registrada',
    'cancelada',
  ]).optional(),

  formaPagamento: formaPagamentoSchema.optional(),

  inicio: z.iso.datetime().optional(),
  fim: z.iso.datetime().optional(),

  pagina: z.coerce.number()
    .int()
    .min(1)
    .max(100000)
    .default(1),

  limite: z.coerce.number()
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

/* Cancelar venda */

export const cancelarVendaSchema = z.strictObject({
  confirmarDevolucaoRecebimentos: z.boolean().default(false),

  valorDevolucaoConfirmado: z.string()
    .regex(/^\d{1,16}\.\d{2}$/)
    .optional(),
});

export type CancelarVendaInput = z.infer<
  typeof cancelarVendaSchema
>;
export const resumoFinanceiroSchema = z.strictObject({
  inicio: z.iso.datetime(),
  fim: z.iso.datetime(),
}).refine(
  (dados) =>
    Date.parse(dados.inicio) < Date.parse(dados.fim),
  {
    message: 'Período inválido.',
    path: ['fim'],
  },
);

export type ResumoFinanceiroInput = z.infer<
  typeof resumoFinanceiroSchema
>;