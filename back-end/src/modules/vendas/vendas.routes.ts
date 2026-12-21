import { Router } from 'express';
import { z } from 'zod';

import { AppError } from '../../errors/AppError.js';

import {
  verificarOrigem,
} from '../../middlewares/origem.middleware.js';

import {
  registrarVendaSchema,
  buscarProdutosVendaSchema,
  listarVendasSchema
} from './vendas.schema.js';
import {
  cancelarVenda,
} from './vendas-cancelamento.service.js';

import {
  registrarVenda,
  buscarProdutosVenda,
} from './vendas.service.js';
import {
  listarVendas,
  buscarVendaPorId,
} from './vendas-consulta.service.js';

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
/* Histórico de vendas */

router.get('/', async (req, res) => {

  const validacao = listarVendasSchema.safeParse(
    req.query,
  );

  if (!validacao.success) {

    throw new AppError(
      'Parâmetros de consulta inválidos.',
      400,
    );

  }

  const resultado = await listarVendas(
    validacao.data,
  );

  res.status(200).json(resultado);

});

/* Detalhes da venda */

router.get('/:id', async (req, res) => {

  const validacao = z.uuid().safeParse(req.params.id);

  if (!validacao.success) {

    throw new AppError(
      'ID da venda inválido.',
      400,
    );

  }

  const venda = await buscarVendaPorId(
    validacao.data,
  );

  if (!venda) {

    throw new AppError(
      'Venda não encontrada.',
      404,
    );

  }

  res.status(200).json(venda);

});
router.patch(
  '/:id/cancelar',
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

    const resultado = await cancelarVenda(
      id.data,
      administrador.data,
    );

    res.status(200).json({
      message: 'Venda cancelada com sucesso.',
      ...resultado,
    });
  },
);
export default router;
