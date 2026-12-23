import { Router } from 'express';

import {
  exigirAdministrador,
} from '../middlewares/auth.middleware.js';

import adminPerfumesRoutes from '../modules/perfumes/admin-perfumes.routes.js';
import dashboardRoutes from '../modules/dashboard/dashboard.routes.js';
import destaquesRoutes from '../modules/destaques/destaques.routes.js';
import estoqueRoutes from '../modules/estoque/estoque.routes.js';
import imagensRoutes from '../modules/imagens/imagens.routes.js';
import vendasRoutes from '../modules/vendas/vendas.routes.js';
import caixaRoutes from '../modules/caixa/caixa.routes.js';
import recebimentosRoutes from '../modules/recebimentos/recebimentos.routes.js';
const router = Router();



router.use(exigirAdministrador);
router.use('/perfumes', dashboardRoutes);

router.use('/perfumes', destaquesRoutes);

router.use('/perfumes', estoqueRoutes);

router.use('/perfumes', imagensRoutes);
router.use('/recebimentos', recebimentosRoutes);
router.use('/perfumes', adminPerfumesRoutes);
router.use('/vendas', vendasRoutes);
router.use('/caixa', caixaRoutes);
export default router;