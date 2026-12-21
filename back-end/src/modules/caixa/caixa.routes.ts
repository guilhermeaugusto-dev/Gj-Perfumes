import { Router } from 'express';

import { AppError } from '../../errors/AppError.js';
import { listarCaixaSchema } from './caixa.schema.js';
import { listarCaixa } from './caixa.service.js';

const router = Router();

router.get('/', async (req, res) => {
  const validacao = listarCaixaSchema.safeParse(req.query);

  if (!validacao.success) {
    throw new AppError(
      'Filtros de consulta inválidos.',
      400,
    );
  }

  const resultado = await listarCaixa(validacao.data);

  res.status(200).json(resultado);
});

export default router;