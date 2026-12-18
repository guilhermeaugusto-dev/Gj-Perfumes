import type { RequestHandler } from 'express';

import { jwtVerify } from 'jose';
import { z } from 'zod';

import { prisma } from '../database/prisma.js';

import {
  JWT_SECRET,
  JWT_ISSUER,
  JWT_AUDIENCE,
  SESSION_DURATION,
  COOKIE_NAME,
  COOKIE_BASE_OPTIONS,
} from '../modules/auth/auth.config.js';

export const exigirAdministrador: RequestHandler =
  async (req, res, next) => {

    res.set('Cache-Control', 'no-store');

    const token: unknown =
      req.cookies?.[COOKIE_NAME];

    function negarAcesso() {

      res.clearCookie(
        COOKIE_NAME,
        COOKIE_BASE_OPTIONS,
      );

      res.status(401).json({
        message: 'Sessão inválida ou expirada',
      });

    }

    /* Verificar cookie */

    if (
      typeof token !== 'string' ||
      token.length === 0 ||
      token.length > 4096
    ) {

      console.warn(
        '[AUTH] Cookie de autenticação ausente ou inválido.',
        {
          cookieParserAtivo: req.cookies !== undefined,

          cabecalhoCookiePresente:
            Boolean(req.headers.cookie),
        }
      );

      negarAcesso();
      return;

    }

    let administradorId: string;

    /* Validar JWT */

    try {

      const { payload } = await jwtVerify(
        token,
        JWT_SECRET,
        {
          algorithms: ['HS256'],

          issuer: JWT_ISSUER,

          audience: JWT_AUDIENCE,

          requiredClaims: [
            'sub',
            'iat',
            'exp',
          ],

          maxTokenAge: SESSION_DURATION,
        },
      );

      const validacao = z.uuid().safeParse(
        payload.sub,
      );

      if (!validacao.success) {

        console.warn(
          '[AUTH] ID do administrador inválido.'
        );

        negarAcesso();
        return;

      }

      administradorId = validacao.data;

    } catch (error) {

      console.warn(
        '[AUTH] Falha na validação do JWT:',
        error instanceof Error
          ? error.name
          : 'Erro desconhecido'
      );

      negarAcesso();
      return;

    }

    /* Consultar administrador */

    try {

      const administrador =
        await prisma.administrador.findUnique({

          where: {
            id: administradorId,
          },

          select: {
            id: true,
            nome: true,
            email: true,
          },

        });

      if (!administrador) {

        console.warn(
          '[AUTH] Administrador não encontrado.'
        );

        negarAcesso();
        return;

      }

      res.locals.administrador = administrador;

      next();

    } catch {

      console.error(
        '[AUTH] Erro ao consultar administrador no banco.'
      );

      res.status(500).json({
        message: 'Não foi possível verificar a sessão',
      });

    }

  };