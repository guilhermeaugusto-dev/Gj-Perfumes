import { Router } from 'express';

import publicRoutes from './public.routes.js';
import adminRoutes from './admin.routes.js';

import authRoutes from '../modules/auth/auth.routes.js';

const router = Router();


router.use('/auth', authRoutes);


router.use('/admin', adminRoutes);


router.use('/', publicRoutes);

export default router;