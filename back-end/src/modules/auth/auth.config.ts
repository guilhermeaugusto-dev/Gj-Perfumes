import 'dotenv/config';

import type { CookieOptions } from 'express';

/* Validar segredo JWT */

const secret = process.env.JWT_SECRET;

if (!secret || !/^[a-fA-F0-9]{64}$/.test(secret)) {
  throw new Error('JWT_SECRET inválida');
}

/* Validar origem do frontend */

const frontendOrigin = process.env.FRONTEND_ORIGIN;

if (!frontendOrigin) {
  throw new Error('FRONTEND_ORIGIN não configurada');
}

let frontendUrl: URL;

try {
  frontendUrl = new URL(frontendOrigin);
} catch {
  throw new Error('FRONTEND_ORIGIN inválida');
}

if (
  !['http:', 'https:'].includes(frontendUrl.protocol) ||
  frontendUrl.origin !== frontendOrigin
) {
  throw new Error('FRONTEND_ORIGIN inválida');
}

const origemLocal = [
  'localhost',
  '127.0.0.1',
  '[::1]',
].includes(frontendUrl.hostname);

const usaHttps = frontendUrl.protocol === 'https:';

if (
  !usaHttps &&
  (
    !origemLocal ||
    process.env.NODE_ENV === 'production' ||
    process.env.CLOUDFLARE_TUNNEL === 'true'
  )
) {
  throw new Error(
    'A origem do frontend deve utilizar HTTPS.',
  );
}

/* Configurações de autenticação */

export const JWT_SECRET = Buffer.from(secret, 'hex');

export const FRONTEND_ORIGIN = frontendUrl.origin;

export const JWT_ISSUER = 'gj-parfums';

export const JWT_AUDIENCE = 'gj-parfums-admin';

export const SESSION_DURATION = 30 * 60;

export const COOKIE_NAME = 'gj_admin_session';

/* Configurações compartilhadas do cookie */

export const COOKIE_BASE_OPTIONS: CookieOptions = {
  httpOnly: true,

  secure: usaHttps,

  sameSite: 'strict',

  path: '/api',
};

/* Configuração para criação do cookie */

export const COOKIE_OPTIONS: CookieOptions = {
  ...COOKIE_BASE_OPTIONS,

  maxAge: SESSION_DURATION * 1000,
};