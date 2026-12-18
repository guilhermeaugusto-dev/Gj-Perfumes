import { Router } from 'express';
import { z } from 'zod';

import { prisma } from '../../database/prisma.js';

import {
  exigirAdministrador,
} from '../../middlewares/auth.middleware.js';

import {
  verificarOrigem,
} from '../../middlewares/origem.middleware.js';

import {
  receberImagem,
  limitarUpload,
} from '../../middlewares/upload.middleware.js';

import {
  salvarImagem,
  ImagemInvalidaError,
  removerImagemSemReferencia,
} from './imagens.service.js';

const router = Router();

router.post(
  '/:id/imagem',

  exigirAdministrador,
  verificarOrigem,
  limitarUpload,
  receberImagem,

  async (req, res, next) => {

    /* Validar ID */

    const validacao = z.uuid().safeParse(
      req.params.id,
    );

    if (!validacao.success) {

      res.status(400).json({
        message: 'ID do perfume inválido.',
      });

      return;
    }

    /* Verificar fotografia */

    if (!req.file) {

      res.status(400).json({
        message: 'Nenhuma fotografia enviada.',
      });

      return;
    }

    try {

      /* Buscar perfume */

      const perfume = await prisma.perfume.findUnique({

        where: {
          id: validacao.data,
        },

        select: {
          id: true,
          imagemUrl: true,
        },

      });

      if (!perfume) {

        res.status(404).json({
          message: 'Perfume não encontrado.',
        });

        return;
      }

      /* Processar e salvar nova fotografia */

      const imagemUrl = await salvarImagem(
        req.file.buffer,
      );

      /* Atualizar banco de dados */

      const resultado = await prisma.perfume.updateMany({

        where: {
          id: perfume.id,
          imagemUrl: perfume.imagemUrl,
        },

        data: {
          imagemUrl,
        },

      });

      /* Verificar alteração concorrente */

      if (resultado.count === 0) {

        await removerImagemSemReferencia(
          imagemUrl,
        );

        res.status(409).json({
          message: 'O perfume foi alterado. Tente novamente.',
        });

        return;
      }

      /* Remover fotografia antiga */

      await removerImagemSemReferencia(
        perfume.imagemUrl,
      );

      /* Enviar uma única resposta */

      res.status(200).json({
        message: 'Fotografia salva com sucesso.',
        imagemUrl,
      });

      return;

    } catch (error) {

      /* Evitar enviar outra resposta */

      if (res.headersSent) {

        next(error);

        return;

      }

      /* Fotografia inválida */

      if (error instanceof ImagemInvalidaError) {

        res.status(400).json({
          message: error.message,
        });

        return;
      }

      /* Erro interno */

      console.error(
        'Erro ao salvar fotografia:',
        error,
      );

      res.status(500).json({
        message: 'Não foi possível salvar a fotografia.',
      });

      return;

    }

  },
);

export default router;