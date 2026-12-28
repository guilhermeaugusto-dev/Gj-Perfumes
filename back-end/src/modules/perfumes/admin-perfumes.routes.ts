import { Router } from 'express';
import { z } from 'zod';

import { Prisma } from '../../generated/prisma/client.js';

import { AppError } from '../../errors/AppError.js';

import {
  verificarOrigem,
} from '../../middlewares/origem.middleware.js';

import {
  criarPerfumeSchema,
  atualizarPerfumeSchema,
  perfumeIdSchema,
  listarArquivadosSchema,
} from './admin-perfumes.schema.js';

import {
  criarPerfume,
  atualizarPerfume,
  arquivarPerfume,
  listarPerfumesArquivados,
  restaurarPerfume,
  buscarPerfumeAdministrativo,
} from './admin-perfumes.service.js';

const router = Router();

/* Verificar conflito de código */

function verificarConflitoCodigo(
  error: unknown,
): boolean {

  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );

}

/* =================================
   LISTAR PERFUMES ARQUIVADOS
================================= */

router.get('/arquivados', async (req, res) => {

  const validacao = listarArquivadosSchema.safeParse(
    req.query,
  );

  if (!validacao.success) {

    res.status(400).json({

      message: 'Parâmetros inválidos.',

      erros: validacao.error.issues.map((erro) => ({
        campo: erro.path.join('.'),
        mensagem: erro.message,
      })),

    });

    return;
  }

  const resultado = await listarPerfumesArquivados(
    validacao.data,
  );

  res.status(200).json(resultado);

});

/* =================================
   CONSULTAR PERFUME ADMINISTRATIVO
================================= */

router.get('/:id', async (req, res) => {

  const validacao = perfumeIdSchema.safeParse(
    req.params.id,
  );

  if (!validacao.success) {

    throw new AppError(
      'ID do perfume inválido.',
      400,
    );

  }

  const perfume = await buscarPerfumeAdministrativo(
    validacao.data,
  );

  if (!perfume) {

    throw new AppError(
      'Perfume não encontrado.',
      404,
    );

  }

  res.status(200).json(perfume);

});

/* =================================
   CADASTRAR PERFUME
================================= */

router.post(
  '/',

  verificarOrigem,

  async (req, res) => {

    /* Verificar administrador */

    const administrador = z.uuid().safeParse(
      res.locals.administrador?.id,
    );

    if (!administrador.success) {

      res.status(401).json({
        message: 'Sessão inválida ou expirada.',
      });

      return;
    }

    /* Validar dados */

    const resultado = criarPerfumeSchema.safeParse(
      req.body,
    );

    if (!resultado.success) {

      res.status(400).json({

        message: 'Dados inválidos.',

        erros: resultado.error.issues.map((erro) => ({
          campo: erro.path.join('.'),
          mensagem: erro.message,
        })),

      });

      return;

    }

    try {

      const perfume = await criarPerfume(
        resultado.data,
        administrador.data,
      );

      res.status(201).json({

        message: 'Perfume cadastrado com sucesso.',

        perfume,

      });

    } catch (error) {

      /* Código duplicado */

      if (verificarConflitoCodigo(error)) {

        res.status(409).json({

          message:
            'Já existe um perfume com os dados informados. Verifique o código do produto.',

        });

        return;

      }

      console.error(
        'Erro ao cadastrar perfume:',
        error,
      );

      res.status(500).json({

        message:
          'Não foi possível cadastrar o perfume.',

      });

    }

  },
);

/* =================================
   RESTAURAR PERFUME
================================= */

router.patch(
  '/:id/restaurar',

  verificarOrigem,

  async (req, res) => {

    const validacao = perfumeIdSchema.safeParse(
      req.params.id,
    );

    if (!validacao.success) {

      throw new AppError(
        'Identificador do perfume inválido.',
        400,
      );

    }

    const restaurado = await restaurarPerfume(
      validacao.data,
    );

    if (!restaurado) {

      throw new AppError(
        'Perfume arquivado não encontrado.',
        404,
      );

    }

    res.status(200).json({
      message: 'Perfume restaurado com sucesso.',
    });

  },
);

/* =================================
   ATUALIZAR PERFUME
================================= */

router.patch(
  '/:id',

  verificarOrigem,

  async (req, res) => {

    /* Validar ID */

    const idValidado = perfumeIdSchema.safeParse(
      req.params.id,
    );

    if (!idValidado.success) {

      res.status(400).json({
        message: 'Identificador do perfume inválido.',
      });

      return;

    }

    /* Validar dados */

    const resultado = atualizarPerfumeSchema.safeParse(
      req.body,
    );

    if (!resultado.success) {

      res.status(400).json({

        message: 'Dados inválidos.',

        erros: resultado.error.issues.map((erro) => ({
          campo: erro.path.join('.'),
          mensagem: erro.message,
        })),

      });

      return;

    }

    try {

      const perfume = await atualizarPerfume(
        idValidado.data,
        resultado.data,
      );

      if (!perfume) {

        res.status(404).json({
          message: 'Perfume não encontrado.',
        });

        return;

      }

      res.status(200).json({
        message: 'Perfume atualizado com sucesso.',
        perfume,
      });

    } catch (error) {

      if (error instanceof AppError) {
        res.status(error.statusCode).json({
          message: error.message,
        });
        return;
      }

      /* Código duplicado */

      if (verificarConflitoCodigo(error)) {

        res.status(409).json({

          message:
            'Já existe um perfume com os dados informados. Verifique o código do produto.',

        });

        return;

      }

      console.error(
        'Erro ao atualizar perfume:',
        error,
      );

      res.status(500).json({

        message:
          'Não foi possível atualizar o perfume.',

      });

    }

  },
);

/* =================================
   ARQUIVAR PERFUME
================================= */

router.delete(
  '/:id',

  verificarOrigem,

  async (req, res) => {

    const validacao = perfumeIdSchema.safeParse(
      req.params.id,
    );

    if (!validacao.success) {

      res.status(400).json({
        message: 'Identificador do perfume inválido.',
      });

      return;

    }

    try {

      const arquivado = await arquivarPerfume(
        validacao.data,
      );

      if (!arquivado) {

        res.status(404).json({
          message: 'Perfume não encontrado.',
        });

        return;

      }

      res.status(204).end();

    } catch (error) {

      console.error(
        'Erro ao arquivar perfume:',
        error,
      );

      res.status(500).json({

        message:
          'Não foi possível arquivar o perfume.',

      });

    }

  },
);

export default router;