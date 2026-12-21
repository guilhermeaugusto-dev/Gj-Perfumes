import { Router } from 'express';
import { z } from 'zod';

import { prisma } from '../../database/prisma.js';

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

/* Limpeza segura de fotografias */

async function tentarRemoverImagem(
  imagemUrl: string | null,
): Promise<void> {

  if (!imagemUrl) {
    return;
  }

  try {

    await removerImagemSemReferencia(
      imagemUrl,
    );

  } catch {

    console.error(
      'Não foi possível realizar a limpeza da fotografia.',
    );

  }

}

/* Upload de fotografia */

router.post(
  '/:id/imagem',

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

    let novaImagemUrl: string | null = null;

    try {

      /* Buscar perfume ativo */

      const perfume = await prisma.perfume.findFirst({

        where: {
          id: validacao.data,
          arquivadoEm: null,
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

      novaImagemUrl = imagemUrl;

      /* Atualizar banco de dados */

      const resultado = await prisma.perfume.updateMany({

        where: {
          id: perfume.id,
          arquivadoEm: null,
          imagemUrl: perfume.imagemUrl,
        },

        data: {
          imagemUrl,
        },

      });

      /* Verificar alteração concorrente */

      if (resultado.count === 0) {

        await tentarRemoverImagem(
          novaImagemUrl,
        );

        res.status(409).json({
          message:
            'O perfume foi alterado. Tente novamente.',
        });

        return;
      }

      /*
        A nova fotografia já está vinculada
        ao perfume no banco de dados.
      */

      novaImagemUrl = null;

      /* Remover fotografia antiga */

      await tentarRemoverImagem(
        perfume.imagemUrl,
      );

      /* Enviar resposta */

      res.status(200).json({
        message: 'Fotografia salva com sucesso.',
        imagemUrl,
      });

    } catch (error) {

      /* Limpar fotografia não vinculada */

      await tentarRemoverImagem(
        novaImagemUrl,
      );

      /* Evitar resposta duplicada */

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
        message:
          'Não foi possível salvar a fotografia.',
      });

    }

  },
);

export default router;