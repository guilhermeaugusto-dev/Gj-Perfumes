import { Router } from 'express';
import { z } from 'zod';

import { AppError } from '../../errors/AppError.js';
import { verificarOrigem } from '../../middlewares/origem.middleware.js';

import {
  listarCaixaSchema,
  criarMovimentacaoSchema,
} from './caixa.schema.js';

import { listarCaixa } from './caixa.service.js';
import { registrarEstorno } from './caixa-estorno.service.js';
import { criarMovimentacao } from './caixa-movimentacao.service.js';

const router = Router();

/* Consultar caixa */

router.get('/', async (req, res) => {
  const validacao = listarCaixaSchema.safeParse(req.query);

  if (!validacao.success) {
    throw new AppError('Filtros de consulta inválidos.', 400);
  }

  const resultado = await listarCaixa(validacao.data);

  res.status(200).json(resultado);
});

/* Registrar entrada ou saída manual */

router.post(
  '/',
  verificarOrigem,

  async (req, res) => {
    const administrador = z.uuid().safeParse(
      res.locals.administrador?.id,
    );

    if (!administrador.success) {
      throw new AppError('Sessão inválida ou expirada.', 401);
    }

    const validacao = criarMovimentacaoSchema.safeParse(
      req.body,
    );

    if (!validacao.success) {
      res.status(400).json({
        message: 'Dados da movimentação inválidos.',

        erros: validacao.error.issues.map((erro) => ({
          campo: erro.path.join('.'),
          mensagem: erro.message,
        })),
      });

      return;
    }

    const resultado = await criarMovimentacao(
      validacao.data,
      administrador.data,
    );

    res.status(resultado.repetida ? 200 : 201).json(resultado);
  },
);

/* Registrar estorno de venda à vista */

router.post(
  '/vendas/:id/estorno',
  verificarOrigem,

  async (req, res) => {
    const id = z.uuid().safeParse(req.params.id);

    const administrador = z.uuid().safeParse(
      res.locals.administrador?.id,
    );

    if (!administrador.success) {
      throw new AppError('Sessão inválida.', 401);
    }

    if (!id.success) {
      throw new AppError('ID da venda inválido.', 400);
    }

    const resultado = await registrarEstorno(
      id.data,
      administrador.data,
    );

    res.status(200).json(resultado);
  },
);

export default router;