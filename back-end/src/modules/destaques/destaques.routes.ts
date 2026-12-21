import { Router } from 'express';
import { z } from 'zod';

import {
  verificarOrigem,
} from '../../middlewares/origem.middleware.js';

import {
  definirDestaque,
} from './destaques.service.js';

const router = Router();

router.patch(
  '/:id/destaque',

  verificarOrigem,

  async (req, res) => {

    const id = z.uuid().safeParse(req.params.id);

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

      console.error(
        'Erro ao atualizar destaque:',
        error,
      );

      res.status(500).json({
        message: 'Não foi possível atualizar o destaque.',
      });

    }
  },
);

export default router;