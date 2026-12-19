import { Router } from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { parse } from 'csv-parse/sync';
import User from '../models/User.js';
import Expense from '../models/Expense.js';
import Budget from '../models/Budget.js';
import ImportJob from '../models/ImportJob.js';
import { config } from '../config/env.js';
import { authenticate } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import { percentChange, projectMonthEnd, findAnomalies } from '../services/analytics.js';

const router = Router();
router.param('id', (req, _res, next, id) => next(mongoose.isValidObjectId(id) ? undefined : new HttpError(400, 'Invalid resource ID.')));
const currencies = ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'];
const expenseSchema = z.object({
  provider: z.enum(['AWS', 'Azure', 'GCP', 'Other']), serviceName: z.string().trim().min(1).max(120),
  category: z.enum(['Compute', 'Storage', 'Database', 'Networking', 'Monitoring', 'Other']),
  amount: z.coerce.number().finite().positive().max(100000000), currency: z.enum(currencies),
  billingDate: z.coerce.date(), environment: z.enum(['Development', 'Staging', 'Production']),
  projectName: z.string().trim().max(100).optional().default(''), resourceId: z.string().trim().max(120).optional().default(''),
  description: z.string().trim().max(500).optional().default(''),
});
const expenseUpdate = expenseSchema.partial();
const toExpense = (data, userId) => ({ ...data, userId, amountMinor: Math.round(data.amount * 100) });
const tokenCookie = { httpOnly: true, sameSite: 'lax', secure: config.nodeEnv === 'production', maxAge: 7 * 24 * 60 * 60 * 1000, path: '/' };

router.get('/health', (_req, res) => res.json({ status: 'ok', database: 'managed separately' }));

router.post('/auth/register', async (req, res) => {
  const data = z.object({ name: z.string().trim().min(2).max(80), email: z.string().trim().email().max(254), password: z.string().min(10).max(128) }).parse(req.body);
  const email = data.email.toLowerCase();
  if (await User.exists({ email })) throw new HttpError(409, 'An account with this email already exists.');
  let user;
  try { user = await User.create({ name: data.name, email, passwordHash: await bcrypt.hash(data.password, 12) }); }
  catch (error) { if (error.code === 11000) throw new HttpError(409, 'An account with this email already exists.'); throw error; }
  const token = jwt.sign({}, config.jwtSecret, { subject: user.id, expiresIn: '7d' });
  res.cookie('token', token, tokenCookie).status(201).json({ user: { id: user.id, name: user.name, email: user.email, defaultCurrency: user.defaultCurrency } });
});

router.post('/auth/login', async (req, res) => {
  const data = z.object({ email: z.string().trim().email(), password: z.string().min(1) }).parse(req.body);
  const user = await User.findOne({ email: data.email.toLowerCase() });
  if (!user || !(await bcrypt.compare(data.password, user.passwordHash))) throw new HttpError(401, 'Email or password is incorrect.');
  const token = jwt.sign({}, config.jwtSecret, { subject: user.id, expiresIn: '7d' });
  res.cookie('token', token, tokenCookie).json({ user: { id: user.id, name: user.name, email: user.email, defaultCurrency: user.defaultCurrency } });
});
router.post('/auth/logout', (_req, res) => res.clearCookie('token', { ...tokenCookie, maxAge: undefined }).status(204).end());
router.get('/auth/me', authenticate, (req, res) => res.json({ user: req.user }));

router.use(authenticate);

router.get('/expenses', async (req, res) => {
  const query = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(10), search: z.string().max(100).optional(), category: z.enum(['Compute', 'Storage', 'Database', 'Networking', 'Monitoring', 'Other']).optional(), provider: z.enum(['AWS', 'Azure', 'GCP', 'Other']).optional(), environment: z.enum(['Development', 'Staging', 'Production']).optional(), start: z.coerce.date().optional(), end: z.coerce.date().optional(), sort: z.enum(['billingDate', 'amountMinor', 'serviceName']).default('billingDate'), order: z.enum(['asc', 'desc']).default('desc') }).parse(req.query);
  if (query.start && query.end && query.start > query.end) throw new HttpError(400, 'Start date must be before end date.');
  const filter = { userId: req.user.id };
  if (query.category) filter.category = query.category;
  if (query.provider) filter.provider = query.provider;
  if (query.environment) filter.environment = query.environment;
  if (query.search) filter.serviceName = { $regex: query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (query.start || query.end) filter.billingDate = { ...(query.start ? { $gte: query.start } : {}), ...(query.end ? { $lte: query.end } : {}) };
  const [items, total] = await Promise.all([Expense.find(filter).sort({ [query.sort]: query.order === 'asc' ? 1 : -1 }).skip((query.page - 1) * query.limit).limit(query.limit), Expense.countDocuments(filter)]);
  res.json({ items, page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) });
});
router.post('/expenses', async (req, res) => {
  const data = toExpense(expenseSchema.parse(req.body), req.user.id);
  const expense = await Expense.create(data);
  res.status(201).json({ expense });
});
router.get('/expenses/:id', async (req, res) => {
  const expense = await Expense.findOne({ _id: req.params.id, userId: req.user.id });
  if (!expense) throw new HttpError(404, 'Expense not found.');
  res.json({ expense });
});
router.patch('/expenses/:id', async (req, res) => {
  const data = expenseUpdate.parse(req.body);
  const changes = { ...data };
  if (data.amount !== undefined) { changes.amountMinor = Math.round(data.amount * 100); delete changes.amount; }
  const expense = await Expense.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, changes, { returnDocument: 'after', runValidators: true });
  if (!expense) throw new HttpError(404, 'Expense not found.');
  res.json({ expense });
});
router.delete('/expenses/:id', async (req, res) => {
  const expense = await Expense.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
  if (!expense) throw new HttpError(404, 'Expense not found.');
  res.status(204).end();
});

const periodBounds = (period) => {
  if (!/^\d{4}-\d{2}$/.test(period)) throw new HttpError(400, 'Period must use YYYY-MM format.');
  const [year, month] = period.split('-').map(Number);
  if (month < 1 || month > 12) throw new HttpError(400, 'Period month must be between 01 and 12.');
  return { start: new Date(Date.UTC(year, month - 1, 1)), end: new Date(Date.UTC(year, month, 1)), days: new Date(Date.UTC(year, month, 0)).getUTCDate() };
};
router.get('/dashboard/summary', async (req, res) => {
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

router.get('/budgets', async (req, res) => {
  const period = String(req.query.period || new Date().toISOString().slice(0, 7));
  periodBounds(period);
  const budgets = await Budget.find({ userId: req.user.id, period }).lean();
  const { start, end } = periodBounds(period);
  const totals = await Expense.aggregate([{ $match: { userId: req.user._id, currency: req.user.defaultCurrency, billingDate: { $gte: start, $lt: end } } }, { $group: { _id: '$category', amount: { $sum: '$amountMinor' } } }]);
  const overall = totals.reduce((sum, row) => sum + row.amount, 0);
  res.json({ budgets: budgets.map((budget) => { const spentMinor = budget.scope === 'Overall' ? overall : totals.find((row) => row._id === budget.scope)?.amount || 0; const utilization = Math.round(spentMinor / budget.amountMinor * 100); const alert = utilization >= 100 ? 'over' : budget.warningThresholds.some((threshold) => utilization >= threshold) ? 'warning' : 'good'; return { ...budget, spentMinor, remainingMinor: budget.amountMinor - spentMinor, utilization, alert }; }) });
});
router.post('/budgets', async (req, res) => {
  const data = z.object({ period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), scope: z.enum(['Overall', 'Compute', 'Storage', 'Database', 'Networking', 'Monitoring', 'Other']).default('Overall'), amount: z.coerce.number().finite().positive().max(100000000), currency: z.enum(currencies), warningThresholds: z.array(z.number().int().min(1).max(200)).optional() }).parse(req.body);
  try { const budget = await Budget.create({ ...data, userId: req.user.id, amountMinor: Math.round(data.amount * 100) }); res.status(201).json({ budget }); }
  catch (error) { if (error.code === 11000) throw new HttpError(409, 'A budget already exists for this scope and period.'); throw error; }
});
router.patch('/budgets/:id', async (req, res) => {
  const data = z.object({ period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(), scope: z.enum(['Overall', 'Compute', 'Storage', 'Database', 'Networking', 'Monitoring', 'Other']).optional(), amount: z.coerce.number().finite().positive().max(100000000).optional(), currency: z.enum(currencies).optional(), warningThresholds: z.array(z.number().int().min(1).max(200)).optional() }).parse(req.body);
  if (data.amount !== undefined) { data.amountMinor = Math.round(data.amount * 100); delete data.amount; }
  const budget = await Budget.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, data, { returnDocument: 'after', runValidators: true });
  if (!budget) throw new HttpError(404, 'Budget not found.');
  res.json({ budget });
});
router.delete('/budgets/:id', async (req, res) => { const result = await Budget.deleteOne({ _id: req.params.id, userId: req.user.id }); if (!result.deletedCount) throw new HttpError(404, 'Budget not found.'); res.status(204).end(); });

router.get('/insights', async (req, res) => {
  const period = String(req.query.period || new Date().toISOString().slice(0, 7));
  const { start, end } = periodBounds(period);
  const rows = await Expense.aggregate([{ $match: { userId: req.user._id, currency: req.user.defaultCurrency, billingDate: { $gte: start, $lt: end } } }, { $group: { _id: { category: '$category', provider: '$provider', environment: '$environment', date: { $dateToString: { date: '$billingDate', format: '%Y-%m-%d' } } }, amount: { $sum: '$amountMinor' } } }]);
  const totalBy = (key) => Object.values(rows.reduce((acc, row) => { const value = row._id[key]; acc[value] = (acc[value] || 0) + row.amount; return acc; }, {})).sort((a, b) => b - a);
  const daily = Object.values(rows.reduce((acc, row) => { const date = row._id.date; acc[date] ||= { date, amountMinor: 0 }; acc[date].amountMinor += row.amount; return acc; }, {}));
  const budgets = await Budget.find({ userId: req.user.id, period }).lean();
  res.json({ period, currency: req.user.defaultCurrency, topCategory: totalBy('category')[0] || 0, topProvider: totalBy('provider')[0] || 0, developmentStagingMinor: rows.filter((row) => ['Development', 'Staging'].includes(row._id.environment)).reduce((sum, row) => sum + row.amount, 0), anomalies: findAnomalies(daily), budgets });
});
router.get('/insights/anomalies', async (req, res) => {
  const period = String(req.query.period || new Date().toISOString().slice(0, 7));
  const { start, end } = periodBounds(period);
  const daily = await Expense.aggregate([
    { $match: { userId: req.user._id, currency: req.user.defaultCurrency, billingDate: { $gte: start, $lt: end } } },
    { $group: { _id: { $dateToString: { date: '$billingDate', format: '%Y-%m-%d' } }, amountMinor: { $sum: '$amountMinor' } } },
    { $project: { _id: 0, date: '$_id', amountMinor: 1 } },
  ]);
  res.json({ anomalies: findAnomalies(daily) });
});

const csvFields = ['provider', 'serviceName', 'category', 'amount', 'currency', 'billingDate', 'environment'];
const normalizeCsv = (row, userId) => {
  const data = expenseSchema.parse(row);
  const fingerprint = [userId, data.provider, data.serviceName.toLowerCase(), data.billingDate.toISOString().slice(0, 10), Math.round(data.amount * 100), data.currency].join('|');
  return { ...toExpense(data, userId), fingerprint };
};
router.post('/imports/preview', async (req, res) => {
  if (typeof req.body.csv !== 'string' || Buffer.byteLength(req.body.csv) > 1024 * 1024) throw new HttpError(413, 'Provide CSV text no larger than 1 MB.');
  let records;
  try { records = parse(req.body.csv, { columns: true, skip_empty_lines: true, trim: true, bom: true, relax_column_count: false }); }
  catch { throw new HttpError(400, 'CSV could not be parsed. Check the header and row formatting.'); }
  if (!records.length || records.length > 1000) throw new HttpError(400, 'CSV must contain between 1 and 1,000 rows.');
  const headers = Object.keys(records[0]);
  if (!csvFields.every((field) => headers.includes(field))) throw new HttpError(400, `Required columns: ${csvFields.join(', ')}.`);
  const rows = records.map((row, index) => { try { return { rowNumber: index + 2, valid: true, record: normalizeCsv(row, req.user.id) }; } catch (error) { return { rowNumber: index + 2, valid: false, error: error.issues?.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ') || 'Invalid row.' }; } });
  const job = await ImportJob.create({ userId: req.user.id, filename: String(req.body.filename || 'billing.csv').slice(0, 160), totalRows: rows.length, successfulRows: rows.filter((row) => row.valid).length, rejectedRows: rows.filter((row) => !row.valid).length, rows, expiresAt: new Date(Date.now() + 30 * 60 * 1000) });
  res.status(201).json({ importId: job.id, totalRows: job.totalRows, validRows: job.successfulRows, rejectedRows: job.rejectedRows, rows: rows.map(({ rowNumber, valid, error }) => ({ rowNumber, valid, error })) });
});
router.post('/imports/confirm', async (req, res) => {
  const { importId } = z.object({ importId: z.string().refine(mongoose.isValidObjectId, 'Invalid import ID.') }).parse(req.body);
  const job = await ImportJob.findOne({ _id: importId, userId: req.user.id, status: 'previewed', expiresAt: { $gt: new Date() } });
  if (!job) throw new HttpError(404, 'Import preview not found or expired.');
  let imported = 0; let duplicates = 0;
  for (const row of job.rows.filter((item) => item.valid)) {
    try { await Expense.create(row.record); imported += 1; }
    catch (error) { if (error.code === 11000) duplicates += 1; else throw error; }
  }
  job.status = 'completed'; job.successfulRows = imported; job.duplicateRows = duplicates; await job.save();
  res.json({ importId: job.id, imported, rejected: job.rejectedRows, duplicates });
});
router.get('/imports', async (req, res) => res.json({ imports: await ImportJob.find({ userId: req.user.id }).select('-rows').sort({ createdAt: -1 }).limit(50) }));
router.get('/imports/:id', async (req, res) => { const job = await ImportJob.findOne({ _id: req.params.id, userId: req.user.id }).select('-rows'); if (!job) throw new HttpError(404, 'Import not found.'); res.json({ import: job }); });

router.get('/settings', (req, res) => res.json({ settings: { name: req.user.name, email: req.user.email, defaultCurrency: req.user.defaultCurrency } }));
router.patch('/settings', async (req, res) => { const data = z.object({ name: z.string().trim().min(2).max(80).optional(), defaultCurrency: z.enum(currencies).optional() }).parse(req.body); const user = await User.findByIdAndUpdate(req.user.id, data, { new: true, runValidators: true }).select('name email defaultCurrency'); res.json({ settings: user }); });

export default router;
