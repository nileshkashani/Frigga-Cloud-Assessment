import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import authRoutes from './auth.js';
import expenseRoutes from './expenses.js';
import dashboardRoutes from './dashboard.js';
import budgetRoutes from './budgets.js';
import insightRoutes from './insights.js';
import importRoutes from './imports.js';
import settingsRoutes from './settings.js';

const router = Router();
router.get('/health', (_req, res) => res.json({ status: 'ok', database: 'managed separately' }));
router.use('/auth', authRoutes);
router.use(authenticate);
router.use('/expenses', expenseRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/budgets', budgetRoutes);
router.use('/insights', insightRoutes);
router.use('/imports', importRoutes);
router.use('/settings', settingsRoutes);

export default router;
