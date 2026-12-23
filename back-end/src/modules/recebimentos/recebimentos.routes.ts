import { Router } from 'express';
import { z } from 'zod';

import { AppError } from '../../errors/AppError.js';
import { verificarOrigem } from '../../middlewares/origem.middleware.js';

import { registrarRecebimentoSchema } from './recebimentos.schema.js';

import { registrarRecebimento } from './recebimentos-pagamento.service.js';
import { alterarVencimentoSchema } from './recebimentos.schema.js';
import {
  estornarRecebimento,
} from './recebimentos-estorno.service.js';
import {
  alterarVencimentoParcela,
} from './recebimentos-parcelas.service.js';

import {
  listarContasSchema,
  paginacaoRecebimentosSchema,
} from './recebimentos.schema.js';

import {
  listarContas,
  buscarContaPorId,
} from './recebimentos-consulta.service.js';

const router = Router();

/* Listar contas */

router.get('/', async (req, res) => {
  const validacao = listarContasSchema.safeParse(req.query);

  if (!validacao.success) {
    throw new AppError('Filtros inválidos.', 400);
  }

  const resultado = await listarContas(validacao.data);

  res.status(200).json(resultado);
});

/* Consultar detalhes */

router.get('/:id', async (req, res) => {
  const id = z.uuid().safeParse(req.params.id);

  const filtros =
    paginacaoRecebimentosSchema.safeParse(req.query);

  if (!id.success || !filtros.success) {
    throw new AppError('Parâmetros inválidos.', 400);
  }

  const resultado = await buscarContaPorId(
    id.data,
    filtros.data.pagina,
    filtros.data.limite,
  );

  if (!resultado) {
    throw new AppError('Conta não encontrada.', 404);
  }

  res.status(200).json(resultado);
});
/* Registrar pagamento de parcela */

router.post(
  '/:id/pagamentos',
  verificarOrigem,

  async (req, res) => {
    const contaId = z.uuid().safeParse(req.params.id);

    if (!contaId.success) {
      throw new AppError('ID da conta inválido.', 400);
    }

    const administrador = z.uuid().safeParse(
      res.locals.administrador?.id,
    );

    if (!administrador.success) {
      throw new AppError('Sessão inválida ou expirada.', 401);
    }

    const validacao = registrarRecebimentoSchema.safeParse(
      req.body,
    );

    if (!validacao.success) {
      res.status(400).json({
        message: 'Dados do recebimento inválidos.',

        erros: validacao.error.issues.map((erro) => ({
          campo: erro.path.join('.'),
          mensagem: erro.message,
        })),
      });

      return;
    }

    const resultado = await registrarRecebimento(
      contaId.data,
      validacao.data,
      administrador.data,
    );

    res.status(resultado.repetida ? 200 : 201).json({
      message: 'Pagamento registrado com sucesso.',
      ...resultado,
    });
  },
);
/* Alterar vencimento da parcela */

router.patch(
  '/:id/parcelas/:parcelaId/vencimento',
  verificarOrigem,

  async (req, res) => {
    const contaId = z.uuid().safeParse(req.params.id);

    const parcelaId = z.uuid().safeParse(
      req.params.parcelaId,
    );

    const validacao = alterarVencimentoSchema.safeParse(
      req.body,
    );

    if (
      !contaId.success ||
      !parcelaId.success ||
      !validacao.success
    ) {
      throw new AppError('Dados inválidos.', 400);
    }

    const resultado = await alterarVencimentoParcela(
      contaId.data,
      parcelaId.data,
      validacao.data.vencimento,
    );

    res.status(200).json({
      message: 'Vencimento atualizado com sucesso.',
      ...resultado,
    });
  },
);
/* Estornar recebimento */

router.post(
  '/:id/pagamentos/:recebimentoId/estorno',
  verificarOrigem,

  async (req, res) => {
    const contaId = z.uuid().safeParse(req.params.id);

    const recebimentoId = z.uuid().safeParse(
      req.params.recebimentoId,
    );

    const administrador = z.uuid().safeParse(
      res.locals.administrador?.id,
    );

    if (!administrador.success) {
      throw new AppError('Sessão inválida ou expirada.', 401);
    }

    if (!contaId.success || !recebimentoId.success) {
      throw new AppError('Identificadores inválidos.', 400);
    }

    const resultado = await estornarRecebimento(
      contaId.data,
      recebimentoId.data,
      administrador.data,
    );

    res.status(resultado.repetida ? 200 : 201).json({
      message: 'Recebimento estornado com sucesso.',
      ...resultado,
    });
  },
);
export default router;