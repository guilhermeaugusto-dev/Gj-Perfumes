import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';

import perfumeRoutes from './modules/perfumes/perfumes.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import imagensRoutes from './modules/imagens/imagens.routes.js';

import {
  DIRETORIO_IMAGENS,
} from './modules/imagens/imagens.service.js';
import adminPerfumesRoutes from './modules/perfumes/admin-perfumes.routes.js';

const app = express();



app.disable('x-powered-by');

app.use(helmet());



app.use(express.json({
  limit: '100kb',
}));

app.use(cookieParser());

app.get('/api/health', (_req, res) => {

  res.status(200).json({
    status: 'ok',
    message: 'API GJ Parfums funcionando',
  });

});


app.use('/api/perfumes', perfumeRoutes);



app.use('/api/auth', authRoutes);

// Fotografias públicas

app.use(
  '/api/imagens/perfumes',

  express.static(DIRETORIO_IMAGENS, {
    maxAge: '7d',
    immutable: true,
    index: false,
    redirect: false,
    dotfiles: 'deny',
  }),
);


app.use(
  '/api/admin/perfumes',
  imagensRoutes,
);
app.use(
  '/api/admin/perfumes',
  adminPerfumesRoutes
);


app.use((_req, res) => {

  res.status(404).json({
    message: 'Rota não encontrada',
  });

});

export default app;