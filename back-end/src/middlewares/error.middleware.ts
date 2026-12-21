import type { ErrorRequestHandler } from 'express';

import { AppError } from '../errors/AppError.js';

interface ErroHttp {
  status?: unknown;
  statusCode?: unknown;
  type?: unknown;
}

export const tratarErros: ErrorRequestHandler = (
  erro: unknown,
  _req,
  res,
  next,
) => {

  /* Verificar se a resposta já foi enviada */

  if (res.headersSent) {
    next(erro);
    return;
  }

  res.setHeader('Cache-Control', 'no-store');

  /* Erros conhecidos da aplicação */

  if (erro instanceof AppError) {
    res.status(erro.statusCode).json({
      message: erro.message,
    });

    return;
  }

  const detalhes: ErroHttp =
    typeof erro === 'object' && erro !== null
      ? (erro as ErroHttp)
      : {};

  /* JSON inválido */

  if (detalhes.type === 'entity.parse.failed') {
    res.status(400).json({
      message: 'O formato JSON enviado é inválido.',
    });

    return;
  }

  /* Requisição muito grande */

  if (detalhes.type === 'entity.too.large') {
    res.status(413).json({
      message:
        'O tamanho da requisição excede o limite permitido.',
    });

    return;
  }

  /* Outros erros de requisição */

  const status =
    detalhes.status ?? detalhes.statusCode;

  if (
    typeof status === 'number' &&
    Number.isInteger(status) &&
    status >= 400 &&
    status < 500
  ) {
    res.status(status).json({
      message:
        'Não foi possível processar a requisição.',
    });

    return;
  }

  /* Erros internos inesperados */

  console.error('[API] Erro interno:', {
    nome:
      erro instanceof Error
        ? erro.name
        : 'Erro desconhecido',
  });

  res.status(500).json({
    message: 'Ocorreu um erro interno no servidor.',
  });
};