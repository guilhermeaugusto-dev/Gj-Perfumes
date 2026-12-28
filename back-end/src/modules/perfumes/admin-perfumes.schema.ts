import { z } from 'zod';

/* Validação do identificador */

export const perfumeIdSchema = z.uuid();

/* Cadastro de perfume */
/* Código do produto */

const codigoSchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(1)
  .max(30)
  .regex(
    /^[A-Z0-9][A-Z0-9_-]*$/,
    'Informe um código válido.',
  )
  .nullable()
  .optional();

/* Custo unitário */

const condicoesDescontoSchema = z.array(
  z.enum(['pix', 'credito_1x', 'dinheiro']),
)
  .max(3)
  .refine(
    (condicoes) => new Set(condicoes).size === condicoes.length,
  );

const custoUnitarioSchema = z
  .number()
  .nonnegative()
  .max(99999999.99)
  .multipleOf(0.01)
  .nullable()
  .optional();
  
const dadosPerfumeSchema = z.strictObject({
  nome: z
    .string()
    .trim()
    .min(1, 'Informe o nome do perfume.')
    .max(150),
codigo: codigoSchema,

custoUnitario: custoUnitarioSchema,
  marca: z
    .string()
    .trim()
    .min(1, 'Informe a marca do perfume.')
    .max(100),

  descricao: z
    .string()
    .trim()
    .max(5000)
    .default(''),

  categoria: z.enum([
    'masculino',
    'feminino',
  ]),

  volumeMl: z
    .number()
    .int()
    .positive()
    .max(10000),

  preco: z
    .number()
    .nonnegative()
    .max(99999999.99)
    .multipleOf(0.01),

  precoPromocional: z
    .number()
    .positive()
    .max(99999999.99)
    .multipleOf(0.01)
    .nullable()
    .default(null),

  promocaoDestaque: z.boolean().default(false),

  condicoesDesconto: condicoesDescontoSchema.default([]),

  quantidade: z
    .number()
    .int()
    .nonnegative()
    .max(1000000)
    .default(0),
});

export const criarPerfumeSchema = dadosPerfumeSchema.refine(
  (dados) =>
    dados.precoPromocional === null ||
    dados.precoPromocional < dados.preco,
  {
    path: ['precoPromocional'],
    message: 'O preço promocional deve ser menor que o preço de venda.',
  },
).refine(
  (dados) =>
    !dados.promocaoDestaque ||
    dados.precoPromocional !== null,
  {
    path: ['promocaoDestaque'],
    message: 'Informe um preço promocional para destacar a promoção.',
  },
).refine(
  (dados) =>
    dados.precoPromocional === null ||
    dados.condicoesDesconto.length > 0,
  {
    path: ['condicoesDesconto'],
    message:
      'Selecione ao menos uma condição de pagamento para a promoção.',
  },
);

export type CriarPerfumeInput = z.infer<
  typeof criarPerfumeSchema
>;

/* Atualização de perfume */

export const atualizarPerfumeSchema =
  dadosPerfumeSchema

    .pick({
  codigo: true,
  nome: true,
  marca: true,
  categoria: true,
  volumeMl: true,
  preco: true,
  precoPromocional: true,
  promocaoDestaque: true,
  condicoesDesconto: true,
  custoUnitario: true,
})

    .extend({
      descricao: z
        .string()
        .trim()
        .max(5000),
    })

    .partial()

    .refine(
      (dados) =>
        dados.precoPromocional == null ||
        dados.preco === undefined ||
        dados.precoPromocional < dados.preco,
      {
        path: ['precoPromocional'],
        message:
          'O preço promocional deve ser menor que o preço de venda.',
      },
    )

    .refine(
      (dados) =>
        dados.precoPromocional !== null ||
        dados.promocaoDestaque !== undefined,
      {
        path: ['promocaoDestaque'],
        message:
          'Desative o destaque da promoção ao remover o preço promocional.',
      },
    )

    .refine(
      (dados) =>
        dados.promocaoDestaque !== true ||
        dados.precoPromocional != null,
      {
        path: ['promocaoDestaque'],
        message:
          'Informe um preço promocional para destacar a promoção.',
      },
    )

    .refine(
      (dados) =>
        dados.precoPromocional === undefined ||
        (
          dados.precoPromocional !== null &&
          dados.condicoesDesconto !== undefined &&
          dados.condicoesDesconto.length > 0
        ) ||
        (
          dados.precoPromocional === null &&
          (
            dados.condicoesDesconto === undefined ||
            dados.condicoesDesconto.length === 0
          )
        ),
      {
        path: ['condicoesDesconto'],
        message:
          'Selecione ao menos uma condição de pagamento para a promoção.',
      },
    )

    .refine(
      (dados) => Object.keys(dados).length > 0,
      {
        message:
          'Informe pelo menos um campo para atualizar.',
      },
    );

export type AtualizarPerfumeInput = z.infer<
  typeof atualizarPerfumeSchema
>;
/* Consulta de perfumes arquivados */

export const listarArquivadosSchema = z.strictObject({

  busca: z
    .string()
    .trim()
    .max(100)
    .optional(),

  pagina: z
    .coerce
    .number()
    .int()
    .min(1)
    .max(100000)
    .default(1),

  limite: z
    .coerce
    .number()
    .int()
    .min(1)
    .max(48)
    .default(12),

});

export type ListarArquivadosInput = z.infer<
  typeof listarArquivadosSchema
>;