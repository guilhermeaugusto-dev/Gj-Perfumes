import { z } from 'zod';

// Identificação do perfume

export const perfumeIdSchema = z.uuid();

// Atualização da quantidade

export const atualizarEstoqueSchema = z.strictObject({

  quantidadeAnterior: z.number()
    .int()
    .nonnegative()
    .max(1000000),

  quantidade: z.number()
    .int()
    .nonnegative()
    .max(1000000),

});

// Tipos

export type AtualizarEstoqueInput = z.infer<
  typeof atualizarEstoqueSchema
>;
/* Consulta de movimentações */

export const listarMovimentacoesSchema = z.strictObject({

  busca: z
    .string()
    .trim()
    .max(100)
    .optional(),

  tipo: z.enum([
    'saldo_inicial',
    'reposicao',
    'ajuste',
    'venda',
    'estorno_venda',
    'fracionamento_entrada',
    'fracionamento_saida',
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

export type ListarMovimentacoesInput = z.infer<
  typeof listarMovimentacoesSchema
>;