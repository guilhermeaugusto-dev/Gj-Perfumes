import { randomBytes } from 'node:crypto';
import { SignJWT } from 'jose';

import { prisma } from '../../database/prisma.js';

import {
  gerarHashSenha,
  verificarSenha,
} from './password.js';

import {
  JWT_SECRET,
  JWT_ISSUER,
  JWT_AUDIENCE,
  SESSION_DURATION,
} from './auth.config.js';

let hashAlternativo: Promise<string> | undefined;

export async function autenticarAdministrador(
  email: string,
  senha: string,
) {
  // Hash fictício para reduzir diferenças de tempo
  // entre contas existentes e inexistentes

  hashAlternativo ??= gerarHashSenha(
    randomBytes(32).toString('hex'),
  );

  const [administrador, hashFicticio] =
    await Promise.all([
      prisma.administrador.findUnique({
        where: {
          email,
        },

        select: {
          id: true,
          nome: true,
          email: true,
          senhaHash: true,
        },
      }),

      hashAlternativo,
    ]);

  // Verificar senha

  const senhaCorreta = await verificarSenha(
    senha,
    administrador?.senhaHash ?? hashFicticio,
  );

  if (!administrador || !senhaCorreta) {
    return null;
  }

  // Gerar token da sessão

  const token = await new SignJWT({})
    .setProtectedHeader({
      alg: 'HS256',
      typ: 'JWT',
    })
    .setSubject(administrador.id)
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION}s`)
    .sign(JWT_SECRET);

  return {
    token,

    administrador: {
      id: administrador.id,
      nome: administrador.nome,
      email: administrador.email,
    },
  };
}