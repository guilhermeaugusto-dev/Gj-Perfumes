import { Router } from 'express';
import { z } from 'zod';

import {
  verificarOrigem,
} from '../../middlewares/origem.middleware.js';

import {
  atualizarEstoqueSchema,
  perfumeIdSchema,
  listarMovimentacoesSchema,
} from './estoque.schema.js';

import {
  atualizarEstoque,
  listarMovimentacoes,
} from './estoque.service.js';

const router = Router();

/* Atualizar estoque */

router.patch(
  '/:id/estoque',

  verificarOrigem,

  async (req, res) => {

    /* Verificar administrador autenticado */

    const administrador = z.uuid().safeParse(
      res.locals.administrador?.id,
    );

    if (!administrador.success) {

      res.status(401).json({
        message: 'Sessão inválida ou expirada.',
      });

      return;

    }

    /* Validar ID do perfume */

    const idValidado = perfumeIdSchema.safeParse(
      req.params.id,
    );

    if (!idValidado.success) {

      res.status(400).json({
        message: 'Identificador do perfume inválido.',
      });

      return;

    }

    /* Validar quantidade */

    const validacao = atualizarEstoqueSchema.safeParse(
      req.body,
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

    try {

      /* Atualizar e registrar movimentação */

      const resultado = await atualizarEstoque(

        idValidado.data,

        validacao.data,

        administrador.data,

      );

      /* Perfume não encontrado */

      if (resultado.tipo === 'nao_encontrado') {

        res.status(404).json({
          message: 'Perfume não encontrado.',
        });

        return;

      }

      /* Conflito de estoque */

      if (resultado.tipo === 'conflito') {

        res.status(409).json({

          message:
            'O estoque foi alterado. Atualize os dados e tente novamente.',

          quantidadeAtual:
            resultado.quantidadeAtual,

        });

        return;

      }

      /* Sucesso */

      res.status(200).json({

        message: 'Estoque atualizado com sucesso.',

        perfume: resultado.perfume,

      });

    } catch (error) {

      console.error(
        'Erro ao atualizar estoque:',
        error,
      );

      res.status(500).json({

        message:
          'Não foi possível atualizar o estoque.',

      });

    }

  },
);
/* Histórico de movimentações */

router.get('/movimentacoes', async (req, res) => {

  const validacao =
    listarMovimentacoesSchema.safeParse(req.query);

  if (!validacao.success) {

    res.status(400).json({

      message: 'Filtros inválidos.',

      erros: validacao.error.issues.map((erro) => ({
        campo: erro.path.join('.'),
        mensagem: erro.message,
      })),

    });

    return;

  }

  const resultado = await listarMovimentacoes(
    validacao.data,
  );

  res.status(200).json(resultado);

});
export default router;