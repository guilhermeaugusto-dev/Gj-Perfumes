import { Router } from 'express';
import { z } from 'zod';

import {
  filtrosPerfumesSchema,
} from './catalogo.schema.js';
import { AppError } from '../../errors/AppError.js';

import {
  listarPerfumes,
  listarMarcas,
  buscarPerfumePorId,
} from './catalogo.service.js';

const router = Router();

router.get('/marcas', async (_req, res) => {
  try {
    const marcas = await listarMarcas();

    res.status(200).json(marcas);

  } catch (error) {
    console.error('Erro ao consultar marcas:', error);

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

  } catch (error) {
    console.error('Erro ao consultar perfumes:', error);

    res.status(500).json({
      message: 'Não foi possível consultar os perfumes',
    });
  }
});


/* Buscar perfume pelo ID */

router.get('/:id', async (req, res) => {

  const validacao = z.uuid().safeParse(
    req.params.id,
  );

  if (!validacao.success) {
    throw new AppError(
      'ID do perfume inválido',
      400,
    );
  }

  const perfume = await buscarPerfumePorId(
    validacao.data,
  );

  if (!perfume) {
    throw new AppError(
      'Perfume não encontrado',
      404,
    );
  }

  res.status(200).json(perfume);
});



export default router;