import { config } from 'dotenv';
import { resolve } from 'node:path';

import { defineConfig } from 'prisma/config';

config({
  path: resolve(process.cwd(), '.env.migrations'),
  quiet: true,
});

export default defineConfig({
  schema: 'prisma/schema.prisma',

  migrations: {
    path: 'prisma/migrations',
  },

  datasource: {
    url: process.env.MIGRATION_DATABASE_URL ?? '',
  },
});