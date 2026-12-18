import { Router } from 'express';
import { z } from 'zod';

import {
  filtrosPerfumesSchema,
} from './perfumes.schema.js';

import {
  listarPerfumes,
  listarMarcas,
  buscarPerfumePorId,
} from './perfumes.service.js';

const router = Router();

// Listagem de marcas

router.get('/marcas', async (_req, res) => {
  try {
    const marcas = await listarMarcas();

    res.status(200).json(marcas);

  } catch {
    console.error('Erro ao consultar marcas');

    res.status(500).json({
      message: 'Não foi possível consultar as marcas',
    });
  }
});

// Listagem de perfumes

router.get('/', async (req, res) => {
  const validacao = filtrosPerfumesSchema.safeParse(
    req.query,
  );

  if (!validacao.success) {
    res.status(400).json({
      message: 'Parâmetros de consulta inválidos',

      erros: validacao.error.issues.map((erro) => ({
        campo: erro.path.join('.'),
        mensagem: erro.message,
      })),
    });

    return;
  }

  try {
    const resultado = await listarPerfumes(
      validacao.data,
    );

    res.status(200).json(resultado);

  } catch {
    console.error('Erro ao consultar perfumes');

    res.status(500).json({
      message: 'Não foi possível consultar os perfumes',
    });
  }
});


router.get('/:id', async (req, res) => {
  const validacao = z.uuid().safeParse(
    req.params.id,
  );

  if (!validacao.success) {
    res.status(400).json({
      message: 'ID do perfume inválido',
    });

    return;
  }

  try {
    const perfume = await buscarPerfumePorId(
      validacao.data,
    );

    if (!perfume) {
      res.status(404).json({
        message: 'Perfume não encontrado',
      });

      return;
    }

    res.status(200).json(perfume);

  } catch {
    console.error('Erro ao consultar perfume');

    res.status(500).json({
      message: 'Não foi possível consultar o perfume',
    });
  }
});



export default router;