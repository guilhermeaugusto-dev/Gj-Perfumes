import { Router } from 'express';

import { z } from 'zod';

import {
  definirDestaque,
} from './destaques.service.js';
import {
  exigirAdministrador,
} from '../../middlewares/auth.middleware.js';

import {
  verificarOrigem,
} from '../../middlewares/origem.middleware.js';

import {
  criarPerfumeSchema,
  atualizarPerfumeSchema,
  atualizarEstoqueSchema,
  perfumeIdSchema,
} from './admin-perfumes.schema.js';


import {
  criarPerfume,
  atualizarPerfume,
  excluirPerfume,
  atualizarEstoque,
} from './admin-perfumes.service.js';
import {
  buscarResumoDashboard,
} from './dashboard.service.js';
const router = Router();



router.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');

  next();
});

/* Proteger todas as rotas administrativas */

router.use(exigirAdministrador);

/* Cadastrar perfume */

router.post(
  '/',
  verificarOrigem,
  async (req, res) => {

    const resultado = criarPerfumeSchema.safeParse(
      req.body
    );

    if (!resultado.success) {
      res.status(400).json({
        message: 'Dados inválidos.',

        erros: resultado.error.issues.map((erro) => ({
          campo: erro.path.join('.'),
          mensagem: erro.message,
        })),
      });

      return;
    }

    try {
      const perfume = await criarPerfume(
        resultado.data
      );

      res.status(201).json({
        message: 'Perfume cadastrado com sucesso.',
        perfume,
      });

    } catch (error) {
      console.error(
        'Erro ao cadastrar perfume:',
        error
      );

      res.status(500).json({
        message: 'Não foi possível cadastrar o perfume.',
      });
    }
  }
);
router.get('/resumo', async (_req, res) => {

  try {

    const resumo = await buscarResumoDashboard();

    res.status(200).json(resumo);

  } catch (error) {

    console.error(
      'Erro ao consultar dashboard:',
      error
    );

    res.status(500).json({
      message: 'Não foi possível carregar o dashboard.',
    });

  }

});
/* Atualizar perfume */

router.patch(
  '/:id',
  verificarOrigem,
  async (req, res) => {

    /* Validar ID */

    const idValidado = perfumeIdSchema.safeParse(
      req.params.id
    );

    if (!idValidado.success) {

      res.status(400).json({
        message: 'Identificador do perfume inválido.',
      });

      return;

    }

    /* Validar dados */

    const resultado = atualizarPerfumeSchema.safeParse(
      req.body
    );

    if (!resultado.success) {

      res.status(400).json({

        message: 'Dados inválidos.',

        erros: resultado.error.issues.map((erro) => ({
          campo: erro.path.join('.'),
          mensagem: erro.message,
        })),

      });

      return;

    }

    /* Atualizar no banco */

    try {

      const perfume = await atualizarPerfume(
        idValidado.data,
        resultado.data
      );

      if (!perfume) {

        res.status(404).json({
          message: 'Perfume não encontrado.',
        });

        return;

      }

      res.status(200).json({
        message: 'Perfume atualizado com sucesso.',
        perfume,
      });

    } catch (error) {

      console.error(
        'Erro ao atualizar perfume:',
        error
      );

      res.status(500).json({
        message: 'Não foi possível atualizar o perfume.',
      });

    }

  }
);
/* Excluir perfume */

router.delete(
  '/:id',
  verificarOrigem,
  async (req, res) => {

    /* Validar ID */

    const validacao = perfumeIdSchema.safeParse(
      req.params.id
    );

    if (!validacao.success) {

      res.status(400).json({
        message: 'Identificador do perfume inválido.',
      });

      return;

    }

    /* Excluir do banco */

    try {

      const excluido = await excluirPerfume(
        validacao.data
      );

      if (!excluido) {

        res.status(404).json({
          message: 'Perfume não encontrado.',
        });

        return;

      }

      res.status(204).end();

    } catch (error) {

      console.error(
        'Erro ao excluir perfume:',
        error
      );

      res.status(500).json({
        message: 'Não foi possível excluir o perfume.',
      });

    }

  }
);
/* Atualizar estoque */

router.patch(
  '/:id/estoque',
  verificarOrigem,
  async (req, res) => {

    /* Validar ID */

    const idValidado = perfumeIdSchema.safeParse(
      req.params.id
    );

    if (!idValidado.success) {

      res.status(400).json({
        message: 'Identificador do perfume inválido.',
      });

      return;

    }

    /* Validar quantidade */

    const validacao = atualizarEstoqueSchema.safeParse(
      req.body
    );

    if (!validacao.success) {

      res.status(400).json({

        message: 'Quantidade de estoque inválida.',

        erros: validacao.error.issues.map((erro) => ({
          campo: erro.path.join('.'),
          mensagem: erro.message,
        })),

      });

      return;

    }

    /* Atualizar estoque */

    try {

      const resultado = await atualizarEstoque(
        idValidado.data,
        validacao.data
      );

      if (resultado.tipo === 'nao_encontrado') {

        res.status(404).json({
          message: 'Perfume não encontrado.',
        });

        return;

      }

      if (resultado.tipo === 'conflito') {

        res.status(409).json({

          message:
            'O estoque foi alterado. Atualize os dados e tente novamente.',

          quantidadeAtual:
            resultado.quantidadeAtual,

        });

        return;

      }

      res.status(200).json({

        message: 'Estoque atualizado com sucesso.',

        perfume: resultado.perfume,

      });

    } catch (error) {

      console.error(
        'Erro ao atualizar estoque:',
        error
      );

      res.status(500).json({
        message: 'Não foi possível atualizar o estoque.',
      });

    }

  }
);
router.patch(
  '/:id/destaque',

  verificarOrigem,

  async (req, res) => {

    const id = z.uuid().safeParse(
      req.params.id,
    );

    const validacao = z.strictObject({
      destaque: z.boolean(),
    }).safeParse(req.body);

    if (!id.success || !validacao.success) {

      res.status(400).json({
        message: 'Dados inválidos.',
      });

      return;
    }

    try {

      const resultado = await definirDestaque(
        id.data,
        validacao.data.destaque,
      );

      if (resultado === null) {

        res.status(404).json({
          message: 'Perfume não encontrado.',
        });

        return;
      }

      res.status(200).json({
        message: 'Destaque atualizado com sucesso.',
      });

    } catch (error) {

      console.error('Erro ao atualizar destaque:', error);

      res.status(500).json({
        message: 'Não foi possível atualizar o destaque.',
      });

    }

  },
);
export default router;