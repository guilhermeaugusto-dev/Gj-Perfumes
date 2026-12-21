import express, { Router } from 'express';

import catalogoRoutes from '../modules/catalogo/catalogo.routes.js';

import {
  DIRETORIO_IMAGENS,
} from '../modules/imagens/imagens.service.js';

const router = Router();



router.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'API GJ Parfums funcionando',
  });
});

/* Catálogo público */

router.use('/perfumes', catalogoRoutes);

/* Fotografias públicas */

router.use(
  '/imagens/perfumes',

  express.static(DIRETORIO_IMAGENS, {
    maxAge: '7d',
    immutable: true,
    index: false,
    redirect: false,
    dotfiles: 'deny',
  }),
);

export default router;