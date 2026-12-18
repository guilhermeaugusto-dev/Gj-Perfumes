import 'dotenv/config';

import type { CookieOptions } from 'express';

const secret = process.env.JWT_SECRET;

if (!secret || !/^[a-fA-F0-9]{64}$/.test(secret)) {
  throw new Error('JWT_SECRET inválida');
}

const frontendOrigin = process.env.FRONTEND_ORIGIN;

if (!frontendOrigin) {
  throw new Error('FRONTEND_ORIGIN não configurada');
}

export const JWT_SECRET = Buffer.from(
  secret,
  'hex',
);

export const FRONTEND_ORIGIN = frontendOrigin;

export const JWT_ISSUER = 'gj-parfums';

export const JWT_AUDIENCE = 'gj-parfums-admin';

export const SESSION_DURATION = 30 * 60;

export const COOKIE_NAME = 'gj_admin_session';

// Configurações compartilhadas

export const COOKIE_BASE_OPTIONS: CookieOptions = {
  httpOnly: true,

  secure: process.env.NODE_ENV === 'production',

  sameSite: 'strict',

  path: '/api',
};

// Configuração para criação do cookie

export const COOKIE_OPTIONS: CookieOptions = {
  ...COOKIE_BASE_OPTIONS,

  maxAge: SESSION_DURATION * 1000,
};