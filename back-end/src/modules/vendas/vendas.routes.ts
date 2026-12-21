import { Router } from 'express';
import { z } from 'zod';

import { AppError } from '../../errors/AppError.js';

import {
  verificarOrigem,
} from '../../middlewares/origem.middleware.js';

import {
  registrarVendaSchema,
  buscarProdutosVendaSchema,
} from './vendas.schema.js';

import {
  registrarVenda,
  buscarProdutosVenda,
} from './vendas.service.js';

const router = Router();

/* Registrar venda */

router.post(
  '/',

  verificarOrigem,

  async (req, res) => {

    /* Verificar administrador */

    const administrador = z.uuid().safeParse(
      res.locals.administrador?.id,
    );

    if (!administrador.success) {

      throw new AppError(
        'Sessão inválida ou expirada.',
        401,
      );

    }

    /* Validar dados da venda */

    const validacao = registrarVendaSchema.safeParse(
      req.body,
    );

    if (!validacao.success) {

      res.status(400).json({

        message: 'Dados da venda inválidos.',

        erros: validacao.error.issues.map((erro) => ({
          campo: erro.path.join('.'),
          mensagem: erro.message,
        })),

      });

      return;

    }

    /* Registrar */

    const resultado = await registrarVenda(
      validacao.data,
      administrador.data,
    );

    res.status(resultado.repetida ? 200 : 201).json({

      message: resultado.repetida
        ? 'Esta venda já foi registrada.'
        : 'Venda registrada com sucesso.',

      venda: resultado.venda,

      repetida: resultado.repetida,

    });

  },
);

router.get('/produtos', async (req, res) => {

  const validacao = buscarProdutosVendaSchema.safeParse(
    req.query,
  );

  if (!validacao.success) {

    throw new AppError(
      'Parâmetros de pesquisa inválidos.',
      400,
    );

  }

  const resultado = await buscarProdutosVenda(
    validacao.data,
  );

  res.status(200).json(resultado);

});

export default router;
