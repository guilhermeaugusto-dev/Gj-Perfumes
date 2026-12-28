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

const usandoHttps =
  process.env.FRONTEND_ORIGIN?.startsWith('https://') === true;

/* Identificação do servidor */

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

/* Cabeçalhos de segurança */

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],

        scriptSrc: ["'self'"],

        scriptSrcAttr: ["'none'"],

        styleSrc: [
          "'self'",
          "'unsafe-inline'",
          'https://fonts.googleapis.com',
        ],

        fontSrc: [
          "'self'",
          'https://fonts.gstatic.com',
          'data:',
        ],

        imgSrc: [
          "'self'",
          'data:',
          'blob:',
        ],

        connectSrc: ["'self'"],

        objectSrc: ["'none'"],

        frameSrc: ["'none'"],

        frameAncestors: ["'none'"],

        baseUri: ["'none'"],

        formAction: ["'self'"],

        upgradeInsecureRequests:
          usandoHttps ? [] : null,
      },
    },

    xFrameOptions: {
      action: 'deny',
    },

    strictTransportSecurity: usandoHttps
      ? {
          maxAge: 31536000,
          includeSubDomains: false,
        }
      : false,

    referrerPolicy: {
      policy: 'no-referrer',
    },
  }),
);

/* Bloquear caminhos de arquivos ocultos */

app.use((req, res, next) => {
  let caminho: string;

  try {
    caminho = decodeURIComponent(req.path);
  } catch {
    res.status(400).json({
      message: 'Requisição inválida.',
    });

    return;
  }

  const possuiArquivoOculto = caminho
    .split(/[\\/]/)
    .some((parte) => parte.startsWith('.'));

  if (possuiArquivoOculto) {
    res.status(404).json({
      message: 'Rota não encontrada.',
    });

    return;
  }

  next();
});

/* Configuração das requisições */

app.use(
  express.json({
    limit: '100kb',
    type: (req) =>
      !req.url?.startsWith('/api/admin/vendas/importacao'),
  }),
);

app.use(cookieParser());

/* Impedir cache de informações administrativas */

app.use(
  ['/api/admin', '/api/auth'],

  (_req, res, next) => {
    res.setHeader(
      'Cache-Control',
      'no-store',
    );

    next();
  },
);

/* Rotas da API */

app.use('/api', apiRoutes);



app.use('/api', (_req, res) => {
  res.status(404).json({
    message: 'Rota não encontrada.',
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

      setHeaders(res, caminho) {
        if (extname(caminho) === '.html') {
          res.setHeader(
            'Cache-Control',
            'no-store',
          );
        }
      },
    }),
  );

  /* Rotas do React Router */

  app.use((req, res, next) => {
    const navegacao =
      (
        req.method === 'GET' ||
        req.method === 'HEAD'
      ) &&
      req.get('accept')?.includes('text/html') &&
      !extname(req.path);

    if (!navegacao) {
      next();
      return;
    }

    res.setHeader(
      'Cache-Control',
      'no-store',
    );

    res.sendFile(indexHtml);
  });
}

/* Rotas inexistentes */

app.use((_req, res) => {
  res.status(404).json({
    message: 'Rota não encontrada.',
  });
});

/* Tratamento global de erros */

app.use(tratarErros);

export default app;