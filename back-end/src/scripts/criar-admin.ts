import 'dotenv/config';

import { input, password } from '@inquirer/prompts';
import { z } from 'zod';

import { prismaAdmin as prisma } from './prisma-admin.js';

import {
  gerarHashSenha,
} from '../modules/auth/password.js';

async function main() {

  console.log('\n=== Cadastro de administrador ===\n');

  /* Nome */

  const nome = (
    await input({
      message: 'Nome do administrador:',

      validate: (value) =>
        value.trim().length > 0 &&
        value.trim().length <= 100
          ? true
          : 'Informe um nome válido.',
    })
  ).trim();

  /* E-mail */

  const emailSchema = z
    .string()
    .trim()
    .max(254)
    .email();

  const email = (
    await input({
      message: 'E-mail:',

      validate: (value) =>
        emailSchema.safeParse(value).success
          ? true
          : 'Informe um e-mail válido.',
    })
  ).trim().toLowerCase();

  /* Verificar se já existe */

  const administradorExistente =
    await prisma.administrador.findUnique({
      where: {
        email,
      },

      select: {
        id: true,
      },
    });

  if (administradorExistente) {
    console.log('\nEste e-mail já está cadastrado.');
    return;
  }

  /* Senha */

  const senha = await password({
    message: 'Senha:',
    mask: true,

    validate: (value) =>
      value.length >= 15 && value.length <= 128
        ? true
        : 'A senha deve possuir entre 15 e 128 caracteres.',
  });

  /* Confirmação */

  await password({
    message: 'Confirme a senha:',
    mask: true,

    validate: (value) =>
      value === senha
        ? true
        : 'As senhas não coincidem.',
  });

  /* Gerar hash */

  const senhaHash = await gerarHashSenha(senha);

  /* Cadastrar administrador */

  const administrador =
    await prisma.administrador.create({

      data: {
        nome,
        email,
        senhaHash,
      },

      select: {
        id: true,
        nome: true,
        email: true,
      },

    });

  console.log('\nAdministrador cadastrado com sucesso!');

  console.log(`Nome: ${administrador.nome}`);
  console.log(`E-mail: ${administrador.email}`);
}

main()
  .catch(() => {
    console.error(
      '\nNão foi possível cadastrar o administrador.'
    );

    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });