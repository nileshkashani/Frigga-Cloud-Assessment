import { Router } from 'express';
import Expense from '../models/Expense.js';
import Budget from '../models/Budget.js';
import { periodBounds } from '../utils/period.js';
import { findAnomalies } from '../services/analytics.js';

const router = Router();

router.get('/', async (req, res) => {
  const period = String(req.query.period || new Date().toISOString().slice(0, 7));
  const { start, end } = periodBounds(period);
  const rows = await Expense.aggregate([{ $match: { userId: req.user._id, currency: req.user.defaultCurrency, billingDate: { $gte: start, $lt: end } } }, { $group: { _id: { category: '$category', provider: '$provider', environment: '$environment', date: { $dateToString: { date: '$billingDate', format: '%Y-%m-%d' } } }, amount: { $sum: '$amountMinor' } } }]);
  const totalBy = (key) => Object.values(rows.reduce((acc, row) => { const value = row._id[key]; acc[value] = (acc[value] || 0) + row.amount; return acc; }, {})).sort((a, b) => b - a);
  const daily = Object.values(rows.reduce((acc, row) => { const date = row._id.date; acc[date] ||= { date, amountMinor: 0 }; acc[date].amountMinor += row.amount; return acc; }, {}));
  const budgets = await Budget.find({ userId: req.user.id, period }).lean();
  res.json({ period, currency: req.user.defaultCurrency, topCategory: totalBy('category')[0] || 0, topProvider: totalBy('provider')[0] || 0, developmentStagingMinor: rows.filter((row) => ['Development', 'Staging'].includes(row._id.environment)).reduce((sum, row) => sum + row.amount, 0), anomalies: findAnomalies(daily), budgets });
});
router.get('/anomalies', async (req, res) => {
  const period = String(req.query.period || new Date().toISOString().slice(0, 7));
  const { start, end } = periodBounds(period);
  const daily = await Expense.aggregate([
    { $match: { userId: req.user._id, currency: req.user.defaultCurrency, billingDate: { $gte: start, $lt: end } } },
    { $group: { _id: { $dateToString: { date: '$billingDate', format: '%Y-%m-%d' } }, amountMinor: { $sum: '$amountMinor' } } },
    { $project: { _id: 0, date: '$_id', amountMinor: 1 } },
  ]);
  res.json({ anomalies: findAnomalies(daily) });
});

export default router;
