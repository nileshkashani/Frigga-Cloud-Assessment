import { Router } from 'express';
import { z } from 'zod';
import Expense from '../models/Expense.js';
import { HttpError } from '../middleware/errors.js';
import { expenseSchema, expenseUpdate, toExpense } from '../validators/expense.js';
import { validateObjectId } from '../utils/validateObjectId.js';

const router = Router();
router.param('id', validateObjectId);

router.get('/', async (req, res) => {
  const query = z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
      search: z.string().max(100).optional(),
      category: z
        .enum(['Compute', 'Storage', 'Database', 'Networking', 'Monitoring', 'Other'])
        .optional(),
      provider: z.enum(['AWS', 'Azure', 'GCP', 'Other']).optional(),
      environment: z.enum(['Development', 'Staging', 'Production']).optional(),
      start: z.coerce.date().optional(),
      end: z.coerce.date().optional(),
      sort: z.enum(['billingDate', 'amountMinor', 'serviceName']).default('billingDate'),
      order: z.enum(['asc', 'desc']).default('desc'),
    })
    .parse(req.query);
  if (query.start && query.end && query.start > query.end)
    throw new HttpError(400, 'Start date must be before end date.');
  const filter = { userId: req.user.id };
  if (query.category) filter.category = query.category;
  if (query.provider) filter.provider = query.provider;
  if (query.environment) filter.environment = query.environment;
  if (query.search)
    filter.serviceName = {
      $regex: query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      $options: 'i',
    };
  if (query.start || query.end)
    filter.billingDate = {
      ...(query.start ? { $gte: query.start } : {}),
      ...(query.end ? { $lte: query.end } : {}),
    };
  const [items, total] = await Promise.all([
    Expense.find(filter)
      .sort({ [query.sort]: query.order === 'asc' ? 1 : -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    Expense.countDocuments(filter),
  ]);
  res.json({
    items,
    page: query.page,
    limit: query.limit,
    total,
    pages: Math.ceil(total / query.limit),
  });
});
router.post('/', async (req, res) => {
  const data = toExpense(expenseSchema.parse(req.body), req.user.id);
  const expense = await Expense.create(data);
  res.status(201).json({ expense });
});
router.get('/:id', async (req, res) => {
  const expense = await Expense.findOne({ _id: req.params.id, userId: req.user.id });
  if (!expense) throw new HttpError(404, 'Expense not found.');
  res.json({ expense });
});
router.patch('/:id', async (req, res) => {
  const data = expenseUpdate.parse(req.body);
  const changes = { ...data };
  if (data.amount !== undefined) {
    changes.amountMinor = Math.round(data.amount * 100);
    delete changes.amount;
  }
  const expense = await Expense.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    changes,
    { returnDocument: 'after', runValidators: true },
  );
  if (!expense) throw new HttpError(404, 'Expense not found.');
  res.json({ expense });
});
router.delete('/:id', async (req, res) => {
  const expense = await Expense.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
  if (!expense) throw new HttpError(404, 'Expense not found.');
  res.status(204).end();
});

export default router;
