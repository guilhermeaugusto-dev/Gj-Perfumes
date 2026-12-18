import { z } from 'zod';

export const criarPerfumeSchema = z.strictObject({

  nome: z
    .string()
    .trim()
    .min(1, 'Informe o nome do perfume.')
    .max(150),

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
/* Validação do identificador */

export const perfumeIdSchema = z.uuid();

/* Atualização de perfume */

export const atualizarPerfumeSchema = criarPerfumeSchema

  .pick({
    nome: true,
    marca: true,
    categoria: true,
    volumeMl: true,
    preco: true,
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
      message: 'Informe pelo menos um campo para atualizar.',
    }
  );

export type AtualizarPerfumeInput = z.infer<
  typeof atualizarPerfumeSchema
>;
/* Atualização de estoque */

export const atualizarEstoqueSchema = z.strictObject({

  quantidadeAnterior: z
    .number()
    .int()
    .nonnegative()
    .max(1000000),

  quantidade: z
    .number()
    .int()
    .nonnegative()
    .max(1000000),

});

export type AtualizarEstoqueInput = z.infer<
  typeof atualizarEstoqueSchema
>;