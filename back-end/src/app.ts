import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';

import { resolve, extname } from 'node:path';
import { existsSync } from 'node:fs';

import apiRoutes from './routes/index.js';

import {
  tratarErros,
} from './middlewares/error.middleware.js';

const app = express();

/* Segurança */

app.disable('x-powered-by');
/* Proxy reverso local */

if (process.env.CLOUDFLARE_TUNNEL === 'true') {
  const host = process.env.HOST ?? '127.0.0.1';

  if (host !== '127.0.0.1') {
    throw new Error(
      'O backend deve permanecer acessível somente localmente.',
    );
  }

  app.set('trust proxy', 'loopback');
}

app.use(helmet());

/* Configuração das requisições */

app.use(
  express.json({
    limit: '100kb',
  }),
);

app.use(cookieParser());

/* Rotas da API */
app.use('/api/admin', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

app.use('/api', apiRoutes);

/* Rotas inexistentes da API */

app.use('/api', (_req, res) => {
  res.status(404).json({
    message: 'Rota não encontrada',
  });
});

/* Servir frontend compilado */

if (process.env.SERVIR_FRONTEND === 'true') {
  const frontendDist = resolve(
    process.cwd(),
    '../frontend/dist',
  );

  const indexHtml = resolve(
    frontendDist,
    'index.html',
  );

  if (!existsSync(indexHtml)) {
    throw new Error(
      'Frontend não compilado. Execute npm run build no frontend.',
    );
  }

  app.use(
    express.static(frontendDist, {
      index: false,
      dotfiles: 'deny',
      redirect: false,
    }),
  );

  /* Rotas do React Router */

  app.use((req, res, next) => {
    const navegacao =
      (req.method === 'GET' || req.method === 'HEAD') &&
      req.get('accept')?.includes('text/html') &&
      !extname(req.path);

    if (!navegacao) {
      next();
      return;
    }

    res.setHeader('Cache-Control', 'no-store');

    res.sendFile(indexHtml);
  });
}

/* Rotas inexistentes */

app.use((_req, res) => {
  res.status(404).json({
    message: 'Rota não encontrada',
  });
});

/* Tratamento global de erros */

app.use(tratarErros);

export default app;