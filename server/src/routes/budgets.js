import { Router } from 'express';
import { z } from 'zod';
import Budget from '../models/Budget.js';
import Expense from '../models/Expense.js';
import { HttpError } from '../middleware/errors.js';
import { periodBounds } from '../utils/period.js';
import { currencies } from '../validators/expense.js';
import { validateObjectId } from '../utils/validateObjectId.js';

const router = Router();
router.param('id', validateObjectId);

router.get('/', async (req, res) => {
  const period = String(req.query.period || new Date().toISOString().slice(0, 7));
  periodBounds(period);
  const budgets = await Budget.find({ userId: req.user.id, period }).lean();
  const { start, end } = periodBounds(period);
  const totals = await Expense.aggregate([
    {
      $match: {
        userId: req.user._id,
        billingDate: { $gte: start, $lt: end },
      },
    },
    {
      $group: {
        _id: { category: '$category', currency: '$currency' },
        amount: { $sum: '$amountMinor' },
      },
    },
  ]);
  res.json({
    budgets: budgets.map((budget) => {
      const currencyTotals = totals.filter((row) => row._id.currency === budget.currency);
      const spentMinor =
        budget.scope === 'Overall'
          ? currencyTotals.reduce((sum, row) => sum + row.amount, 0)
          : currencyTotals.find((row) => row._id.category === budget.scope)?.amount || 0;
      const utilization = Math.round((spentMinor / budget.amountMinor) * 100);
      const alert =
        utilization >= 100
          ? 'over'
          : budget.warningThresholds.some((threshold) => utilization >= threshold)
            ? 'warning'
            : 'good';
      return {
        ...budget,
        spentMinor,
        remainingMinor: budget.amountMinor - spentMinor,
        utilization,
        alert,
      };
    }),
  });
});
router.post('/', async (req, res) => {
  const data = z
    .object({
      period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
      scope: z
        .enum(['Overall', 'Compute', 'Storage', 'Database', 'Networking', 'Monitoring', 'Other'])
        .default('Overall'),
      amount: z.coerce.number().finite().positive().max(100000000),
      currency: z.enum(currencies),
      warningThresholds: z.array(z.number().int().min(1).max(200)).optional(),
    })
    .parse(req.body);
  try {
    const budget = await Budget.create({
      ...data,
      userId: req.user.id,
      amountMinor: Math.round(data.amount * 100),
    });
    res.status(201).json({ budget });
  } catch (error) {
    if (error.code === 11000)
      throw new HttpError(409, 'A budget already exists for this scope and period.');
    throw error;
  }
});
router.patch('/:id', async (req, res) => {
  const data = z
    .object({
      period: z
        .string()
        .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
        .optional(),
      scope: z
        .enum(['Overall', 'Compute', 'Storage', 'Database', 'Networking', 'Monitoring', 'Other'])
        .optional(),
      amount: z.coerce.number().finite().positive().max(100000000).optional(),
      currency: z.enum(currencies).optional(),
      warningThresholds: z.array(z.number().int().min(1).max(200)).optional(),
    })
    .parse(req.body);
  if (data.amount !== undefined) {
    data.amountMinor = Math.round(data.amount * 100);
    delete data.amount;
  }
  const budget = await Budget.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, data, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!budget) throw new HttpError(404, 'Budget not found.');
  res.json({ budget });
});
router.delete('/:id', async (req, res) => {
  const result = await Budget.deleteOne({ _id: req.params.id, userId: req.user.id });
  if (!result.deletedCount) throw new HttpError(404, 'Budget not found.');
  res.status(204).end();
});

export default router;
