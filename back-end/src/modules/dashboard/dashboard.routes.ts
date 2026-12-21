import { Router } from 'express';

import {
  buscarResumoDashboard,
} from './dashboard.service.js';

const router = Router();

router.get('/resumo', async (_req, res) => {

  try {

    const resumo = await buscarResumoDashboard();

    res.status(200).json(resumo);

  } catch (error) {

    console.error(
      'Erro ao consultar dashboard:',
      error,
    );

    res.status(500).json({
      message: 'Não foi possível carregar o dashboard.',
    });

  }

});

export default router;