import type { RequestHandler } from 'express';

import {
  FRONTEND_ORIGIN,
} from '../modules/auth/auth.config.js';

export const verificarOrigem: RequestHandler = (
  req,
  res,
  next,
) => {
  const origem = req.get('origin');

  if (origem !== FRONTEND_ORIGIN) {
    res.status(403).json({
      message: 'Origem da requisição não permitida',
    });

    return;
  }

  next();
};