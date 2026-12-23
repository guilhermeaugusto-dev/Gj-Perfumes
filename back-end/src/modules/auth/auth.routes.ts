import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import {
  exigirAdministrador,
} from '../../middlewares/auth.middleware.js';
import {
  autenticarAdministrador,
} from './auth.service.js';

import {
  COOKIE_NAME,
  COOKIE_OPTIONS,
  COOKIE_BASE_OPTIONS,
} from './auth.config.js';

import {
  verificarOrigem,
} from '../../middlewares/origem.middleware.js';

const router = Router();

// Validação dos dados

const loginSchema = z.strictObject({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .pipe(z.email()),

  senha: z
    .string()
    .min(1)
    .max(128),
});

// Limitar tentativas de login

const limitarLogin = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 10,

  standardHeaders: 'draft-8',

  legacyHeaders: false,

  message: {
    message:
      'Muitas tentativas de login. Tente novamente mais tarde.',
  },
});

// Não armazenar respostas de autenticação em cache

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');

  res.on('finish', () => {
    console.log('[AUTH DEBUG]', {
      metodo: req.method,
      rota: req.originalUrl,

      origemRecebida: req.get('origin'),
      origemPermitida: process.env.FRONTEND_ORIGIN,

      status: res.statusCode,

      cookieRecebido: Boolean(
        req.cookies?.[COOKIE_NAME],
      ),

      cookieEnviado: Boolean(
        res.getHeader('Set-Cookie'),
      ),
    });
  });

  next();
});

// Login

router.post(
  '/login',

  verificarOrigem,

  limitarLogin,

  async (req, res) => {
    const validacao = loginSchema.safeParse(
      req.body,
    );

    if (!validacao.success) {
      res.status(400).json({
        message: 'Dados de login inválidos',
      });

      return;
    }

    const { email, senha } = validacao.data;

    try {
      const resultado =
        await autenticarAdministrador(
          email,
          senha,
        );

      if (!resultado) {
        res.status(401).json({
          message: 'E-mail ou senha inválidos',
        });

        return;
      }

      // Armazenar token no cookie

      res.cookie(
        COOKIE_NAME,
        resultado.token,
        COOKIE_OPTIONS,
      );

      res.status(200).json({
        message: 'Login realizado com sucesso',

        administrador: resultado.administrador,
      });

    } catch {
      console.error('Erro na autenticação');

      res.status(500).json({
        message: 'Não foi possível realizar o login',
      });
    }
  },
);
router.get(
  '/me',

  exigirAdministrador,

  (_req, res) => {
    res.status(200).json({
      administrador: res.locals.administrador,
    });
  },
);


router.post(
  '/logout',

  verificarOrigem,

  (_req, res) => {
    res.clearCookie(
      COOKIE_NAME,
      COOKIE_BASE_OPTIONS,
    );

    res.status(204).end();
  },
);


export default router;