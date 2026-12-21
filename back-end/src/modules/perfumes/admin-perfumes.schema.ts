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

const custoUnitarioSchema = z
  .number()
  .nonnegative()
  .max(99999999.99)
  .multipleOf(0.01)
  .nullable()
  .optional();
  
export const criarPerfumeSchema = z.strictObject({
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

  quantidade: z
    .number()
    .int()
    .nonnegative()
    .max(1000000)
    .default(0),
});

export type CriarPerfumeInput = z.infer<
  typeof criarPerfumeSchema
>;

/* Atualização de perfume */

export const atualizarPerfumeSchema =
  criarPerfumeSchema

    .pick({
  codigo: true,
  nome: true,
  marca: true,
  categoria: true,
  volumeMl: true,
  preco: true,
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