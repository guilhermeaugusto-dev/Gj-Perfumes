import { Router } from 'express';
import express from 'express';
import { z } from 'zod';

import { AppError } from '../../errors/AppError.js';
import { verificarOrigem } from '../../middlewares/origem.middleware.js';
import { limitarUpload } from '../../middlewares/upload.middleware.js';
import {
  resumoFinanceiroSchema,
} from './vendas.schema.js';
import {
  buscarResumoFinanceiro,
} from './vendas-consulta.service.js';
import {
  registrarVendaSchema,
  buscarProdutosVendaSchema,
  listarVendasSchema,
  cancelarVendaSchema,
} from './vendas.schema.js';

import {
  registrarVenda,
  buscarProdutosVenda,
} from './vendas.service.js';

import {
  listarVendas,
  buscarVendaPorId,
} from './vendas-consulta.service.js';

import {
  cancelarVenda,
} from './vendas-cancelamento.service.js';
import {
  analisarImportacaoVendas,
  importarVendasPlanilha,
} from './vendas-planilha.service.js';
import { exportarPlanilhaVendas } from './vendas-planilha-exportacao.service.js';

const router = Router();

/* Registrar venda */

router.post(
  '/',
  verificarOrigem,

  async (req, res) => {
    const administrador = z.uuid().safeParse(
      res.locals.administrador?.id,
    );

    if (!administrador.success) {
      throw new AppError('Sessão inválida ou expirada.', 401);
    }

    const validacao = registrarVendaSchema.safeParse(req.body);

    if (!validacao.success) {
      res.status(400).json({
        message: 'Dados da venda inválidos.',

        erros: validacao.error.issues.map((erro) => ({
          campo: erro.path.join('.'),
          mensagem: erro.message,
        })),
      });

      return;
    }

    const resultado = await registrarVenda(
      validacao.data,
      administrador.data,
    );

    res.status(resultado.repetida ? 200 : 201).json({
      message: resultado.repetida
        ? 'Esta venda já foi registrada.'
        : 'Venda registrada com sucesso.',

      venda: resultado.venda,
      repetida: resultado.repetida,
    });
  },
);

/* Buscar produtos */

router.get('/produtos', async (req, res) => {
  const validacao = buscarProdutosVendaSchema.safeParse(
    req.query,
  );

  if (!validacao.success) {
    throw new AppError('Parâmetros de pesquisa inválidos.', 400);
  }

  const resultado = await buscarProdutosVenda(validacao.data);

  res.status(200).json(resultado);
});

/* Histórico de vendas */

router.get('/', async (req, res) => {
  const validacao = listarVendasSchema.safeParse(req.query);

  if (!validacao.success) {
    throw new AppError('Parâmetros de consulta inválidos.', 400);
  }

  const resultado = await listarVendas(validacao.data);

  res.status(200).json(resultado);
});

/* Pré-visualizar importação de vendas */
router.post(
  '/importacao/preview',
  limitarUpload,
  express.json({ limit: '2mb' }),
  async (req, res) => {
    const resultado = await analisarImportacaoVendas(req.body);

    res.status(200).json(resultado);
  },
);

/* Importar vendas históricas */
router.post(
  '/importacao',
  verificarOrigem,
  limitarUpload,
  express.json({ limit: '2mb' }),
  async (req, res) => {
    const administrador = z.uuid().safeParse(
      res.locals.administrador?.id,
    );

    if (!administrador.success) {
      throw new AppError('Sessão inválida ou expirada.', 401);
    }

    const resultado = await importarVendasPlanilha(
      req.body,
      administrador.data,
    );

    res.status(200).json(resultado);
  },
);

/* Exportar planilha de vendas */
router.get('/exportar', async (req, res) => {
  const validacao = listarVendasSchema.safeParse({
    ...req.query,
    pagina: 1,
    limite: 48,
  });

  if (!validacao.success) {
    throw new AppError('Filtros de exportação inválidos.', 400);
  }

  const arquivo = await exportarPlanilhaVendas(validacao.data);
  const nome = `vendas-gj-parfums-${new Date()
    .toISOString()
    .slice(0, 10)}.xlsx`;

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
  res.setHeader('Content-Disposition', `attachment; filename="${nome}"`);
  res.status(200).send(arquivo);
});

/* Detalhes da venda */
router.get('/resumo-financeiro', async (req, res) => {
  const validacao = resumoFinanceiroSchema.safeParse(
    req.query,
  );

  if (!validacao.success) {
    throw new AppError(
      'Período de consulta inválido.',
      400,
    );
  }

  const resultado = await buscarResumoFinanceiro(
    validacao.data,
  );

  res.status(200).json(resultado);
});
export default router;

router.get('/:id', async (req, res) => {
  const validacao = z.uuid().safeParse(req.params.id);

  if (!validacao.success) {
    throw new AppError('ID da venda inválido.', 400);
  }

  const venda = await buscarVendaPorId(validacao.data);

  if (!venda) {
    throw new AppError('Venda não encontrada.', 404);
  }

  res.status(200).json(venda);
});

/* Cancelar venda */

router.patch(
  '/:id/cancelar',
  verificarOrigem,

  async (req, res) => {
    const id = z.uuid().safeParse(req.params.id);

    const administrador = z.uuid().safeParse(
      res.locals.administrador?.id,
    );

    if (!administrador.success) {
      throw new AppError('Sessão inválida ou expirada.', 401);
    }

    if (!id.success) {
      throw new AppError('ID da venda inválido.', 400);
    }

    const validacao = cancelarVendaSchema.safeParse(
      req.body ?? {},
    );

    if (!validacao.success) {
      throw new AppError('Dados de cancelamento inválidos.', 400);
    }

    const resultado = await cancelarVenda(
      id.data,
      administrador.data,
      validacao.data,
    );

    res.status(200).json({
      message: 'Venda cancelada com sucesso.',
      ...resultado,
    });
  },
);
/* Resumo financeiro */

