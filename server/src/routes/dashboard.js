import { Router } from 'express';
import Expense from '../models/Expense.js';
import Budget from '../models/Budget.js';
import { periodBounds } from '../utils/period.js';
import { percentChange, projectMonthEnd } from '../services/analytics.js';

const router = Router();

router.get('/summary', async (req, res) => {
  const period = String(req.query.period || new Date().toISOString().slice(0, 7));
  const month = periodBounds(period);
  const parseDate = (value, fallback) => {
    if (!value) return fallback;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return null;
    const date = new Date(`${value}T00:00:00.000Z`);
    return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
  };
  const start = parseDate(req.query.startDate, month.start);
  const selectedEnd = parseDate(req.query.endDate, new Date());
  if (!start || !selectedEnd || start > selectedEnd) {
    return res.status(400).json({ message: 'Choose a valid date range with the start on or before the end.' });
  }
  const end = new Date(selectedEnd);
  end.setUTCDate(end.getUTCDate() + 1);
  const rangeDays = Math.max(1, Math.ceil((end - start) / 86400000));
  const priorStart = new Date(start.getTime() - rangeDays * 86400000);
  const prior = { start: priorStart, end: start };
  const base = { userId: req.user._id };
  const [allCurrentRows, recent] = await Promise.all([
    Expense.aggregate([
      { $match: { ...base, billingDate: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: {
            category: '$category',
            provider: '$provider',
            environment: '$environment',
            currency: '$currency',
            day: { $dayOfMonth: '$billingDate' },
            month: { $month: '$billingDate' },
            year: { $year: '$billingDate' },
          },
          amount: { $sum: '$amountMinor' },
          count: { $sum: 1 },
        },
      },
    ]),
    Expense.find({ ...base, billingDate: { $gte: start, $lt: end } })
      .sort({ billingDate: -1 })
      .limit(6)
      .lean(),
  ]);
  const currencyCounts = allCurrentRows.reduce((counts, row) => {
    const currency = row._id.currency;
    counts[currency] ||= { count: 0, amount: 0 };
    counts[currency].count += row.count;
    counts[currency].amount += row.amount;
    return counts;
  }, {});
  const currenciesInRange = Object.keys(currencyCounts);
  const currency = currencyCounts[req.user.defaultCurrency]
    ? req.user.defaultCurrency
    : currenciesInRange.sort((a, b) => currencyCounts[b].count - currencyCounts[a].count)[0] || req.user.defaultCurrency;
  const currentRows = allCurrentRows.filter((row) => row._id.currency === currency);
  const [previousRows, budgets] = await Promise.all([
    Expense.aggregate([
      { $match: { ...base, currency, billingDate: { $gte: prior.start, $lt: prior.end } } },
      { $group: { _id: null, amount: { $sum: '$amountMinor' } } },
    ]),
    Budget.find({ userId: req.user.id, period }).lean(),
  ]);
  const count = currentRows.reduce((sum, row) => sum + row.count, 0);
  const total = currentRows.reduce((sum, row) => sum + row.amount, 0);
  const previous = previousRows[0]?.amount || 0;
  const byField = (field) =>
    Object.values(
      currentRows.reduce((acc, row) => {
        const key = row._id[field];
        acc[key] ||= { name: key, amountMinor: 0 };
        acc[key].amountMinor += row.amount;
        return acc;
      }, {}),
    ).sort((a, b) => b.amountMinor - a.amountMinor);
  const days = month.days;
  const day = Math.min(days, Math.max(1, Math.ceil((selectedEnd - month.start) / 86400000) + 1));
  const spendScope = (scope, budgetCurrency) =>
    scope === 'Overall'
      ? allCurrentRows
          .filter((row) => row._id.currency === budgetCurrency)
          .reduce((sum, row) => sum + row.amount, 0)
      : allCurrentRows
          .filter((row) => row._id.currency === budgetCurrency)
          .filter((row) => row._id.category === scope)
          .reduce((sum, row) => sum + row.amount, 0);
  const budgetStatus = budgets.map((budget) => {
    const spentMinor = spendScope(budget.scope, budget.currency);
    const utilization = Math.round((spentMinor / budget.amountMinor) * 100);
    const alert =
      utilization >= 100
        ? 'over'
        : budget.warningThresholds.some((threshold) => utilization >= threshold)
          ? 'warning'
          : 'good';
    return { ...budget, spentMinor, utilization, alert };
  });
  res.json({
    period,
    startDate: start.toISOString().slice(0, 10),
    endDate: selectedEnd.toISOString().slice(0, 10),
    currency,
    availableCurrencies: currenciesInRange,
    totalMinor: total,
    previousMinor: previous,
    changePercent: percentChange(total, previous),
    projectedMinor: projectMonthEnd(total, day, days),
    expenseCount: count,
    byCategory: byField('category'),
    byProvider: byField('provider'),
    byEnvironment: byField('environment'),
    daily: Array.from({ length: rangeDays }, (_, i) => {
      const date = new Date(start.getTime() + i * 86400000);
      const key = date.toISOString().slice(0, 10);
      return {
        day: key,
        amountMinor: currentRows
          .filter((row) => row._id.day === date.getUTCDate() && row._id.month === date.getUTCMonth() + 1 && row._id.year === date.getUTCFullYear())
          .reduce((sum, row) => sum + row.amount, 0),
      };
    }),
    recent,
    budgets: budgetStatus,
  });
});

export default router;
