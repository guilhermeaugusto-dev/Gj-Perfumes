import 'dotenv/config';

import app from './app.js';
import { prisma } from './database/prisma.js';

const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? '127.0.0.1';

if (
  !Number.isInteger(PORT) ||
  PORT < 1 ||
  PORT > 65535
) {
  throw new Error('Porta inválida');
}

async function startServer() {
  try {
    await prisma.perfume.count();

    console.log('Banco de dados conectado');

    app.listen(PORT, HOST, () => {
      console.log('================================');
      console.log('Servidor GJ Parfums iniciado');
      console.log(`API: http://${HOST}:${PORT}`);
      console.log('================================');
    });

  } catch {
    console.error('Erro ao conectar ao banco de dados');

    process.exitCode = 1;
    await prisma.$disconnect();
  }
}

void startServer();