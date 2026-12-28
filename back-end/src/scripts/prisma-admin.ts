import { config } from 'dotenv';
import { resolve } from 'node:path';

import { PrismaPg } from '@prisma/adapter-pg';

import {
  PrismaClient,
} from '../generated/prisma/client.js';

config({
  path: resolve(process.cwd(), '.env.migrations'),
  quiet: true,
});

const connectionString =
  process.env.MIGRATION_DATABASE_URL;

if (!connectionString) {
  throw new Error(
    'MIGRATION_DATABASE_URL não configurada.',
  );
}

const adapter = new PrismaPg({
  connectionString,
});

export const prismaAdmin = new PrismaClient({
  adapter,
});