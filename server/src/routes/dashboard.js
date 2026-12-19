import { Router } from 'express';
import Expense from '../models/Expense.js';
import Budget from '../models/Budget.js';
import { periodBounds } from '../utils/period.js';
import { percentChange, projectMonthEnd } from '../services/analytics.js';

const router = Router();

router.get('/summary', async (req, res) => {
  const period = String(req.query.period || new Date().toISOString().slice(0, 7));
  const { start, end, days } = periodBounds(period);
  const prior = periodBounds(new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() - 1, 1)).toISOString().slice(0, 7));
  const base = { userId: req.user._id, currency: req.user.defaultCurrency };
  const [currentRows, previousRows, recent, budgets, count] = await Promise.all([
    Expense.aggregate([{ $match: { ...base, billingDate: { $gte: start, $lt: end } } }, { $group: { _id: { category: '$category', provider: '$provider', environment: '$environment', day: { $dayOfMonth: '$billingDate' } }, amount: { $sum: '$amountMinor' }, count: { $sum: 1 } } }]),
    Expense.aggregate([{ $match: { ...base, billingDate: { $gte: prior.start, $lt: prior.end } } }, { $group: { _id: null, amount: { $sum: '$amountMinor' } } }]),
    Expense.find({ ...base, billingDate: { $gte: start, $lt: end } }).sort({ billingDate: -1 }).limit(6).lean(),
    Budget.find({ userId: req.user.id, period }).lean(),
    Expense.countDocuments({ ...base, billingDate: { $gte: start, $lt: end } }),
  ]);
  const total = currentRows.reduce((sum, row) => sum + row.amount, 0);
  const previous = previousRows[0]?.amount || 0;
  const byField = (field) => Object.values(currentRows.reduce((acc, row) => { const key = row._id[field]; acc[key] ||= { name: key, amountMinor: 0 }; acc[key].amountMinor += row.amount; return acc; }, {})).sort((a, b) => b.amountMinor - a.amountMinor);
  const day = start.getUTCMonth() === new Date().getUTCMonth() && start.getUTCFullYear() === new Date().getUTCFullYear() ? new Date().getUTCDate() : days;
  const spendScope = (scope) => scope === 'Overall' ? total : currentRows.filter((row) => row._id.category === scope).reduce((sum, row) => sum + row.amount, 0);
  const budgetStatus = budgets.map((budget) => { const spentMinor = spendScope(budget.scope); const utilization = Math.round(spentMinor / budget.amountMinor * 100); const alert = utilization >= 100 ? 'over' : budget.warningThresholds.some((threshold) => utilization >= threshold) ? 'warning' : 'good'; return { ...budget, spentMinor, utilization, alert }; });
  res.json({ period, currency: req.user.defaultCurrency, totalMinor: total, previousMinor: previous, changePercent: percentChange(total, previous), projectedMinor: projectMonthEnd(total, day, days), expenseCount: count, byCategory: byField('category'), byProvider: byField('provider'), byEnvironment: byField('environment'), daily: Array.from({ length: days }, (_, i) => ({ day: i + 1, amountMinor: currentRows.filter((row) => row._id.day === i + 1).reduce((sum, row) => sum + row.amount, 0) })), recent, budgets: budgetStatus });
});

export default router;
