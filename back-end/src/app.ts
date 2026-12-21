import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';

import apiRoutes from './routes/index.js';

import {
  tratarErros,
} from './middlewares/error.middleware.js';

const app = express();

/* Segurança */

app.disable('x-powered-by');

app.use(helmet());

/* Configuração das requisições */

app.use(
  express.json({
    limit: '100kb',
  }),
);

app.use(cookieParser());

/* Rotas da API */

app.use('/api', apiRoutes);

/* Rotas inexistentes */

app.use((_req, res) => {
  res.status(404).json({
    message: 'Rota não encontrada',
  });
});

/* Tratamento global de erros */

app.use(tratarErros);

export default app;