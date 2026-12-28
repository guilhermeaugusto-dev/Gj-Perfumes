import { z } from 'zod';

export const filtrosPerfumesSchema = z.strictObject({
  busca: z
    .string()
    .trim()
    .max(100)
    .default(''),

  categoria: z
    .enum(['masculino', 'feminino'])
    .optional(),

  marca: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .optional(),

  status: z
    .enum(['disponivel', 'esgotado'])
    .optional(),

  destaque: z
    .enum(['true', 'false'])
    .transform((valor) => valor === 'true')
    .optional(),

  promocaoDestaque: z
    .enum(['true', 'false'])
    .transform((valor) => valor === 'true')
    .optional(),

  ordenacao: z
    .enum([
      'nome',
      'nome_desc',
      'menor_preco',
      'maior_preco',
    ])
    .default('nome'),

  pagina: z
    .string()
    .regex(/^[1-9]\d*$/)
    .default('1')
    .transform(Number)
    .pipe(z.number().int().min(1).max(10000)),

  limite: z
    .string()
    .regex(/^[1-9]\d*$/)
    .default('12')
    .transform(Number)
    .pipe(z.number().int().min(1).max(48)),
});

export type FiltrosPerfumes = z.infer<
  typeof filtrosPerfumesSchema
>;