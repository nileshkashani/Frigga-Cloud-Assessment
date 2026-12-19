import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { parse } from 'csv-parse/sync';
import Expense from '../models/Expense.js';
import ImportJob from '../models/ImportJob.js';
import { HttpError } from '../middleware/errors.js';
import { csvFields, normalizeCsv } from '../services/csvImport.js';
import { validateObjectId } from '../utils/validateObjectId.js';

const router = Router();
router.param('id', validateObjectId);

router.post('/preview', async (req, res) => {
  if (typeof req.body.csv !== 'string' || Buffer.byteLength(req.body.csv) > 1024 * 1024)
    throw new HttpError(413, 'Provide CSV text no larger than 1 MB.');
  let records;
  try {
    records = parse(req.body.csv, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      bom: true,
      relax_column_count: false,
    });
  } catch {
    throw new HttpError(400, 'CSV could not be parsed. Check the header and row formatting.');
  }
  if (!records.length || records.length > 1000)
    throw new HttpError(400, 'CSV must contain between 1 and 1,000 rows.');
  const headers = Object.keys(records[0]);
  if (!csvFields.every((field) => headers.includes(field)))
    throw new HttpError(400, `Required columns: ${csvFields.join(', ')}.`);
  const rows = records.map((row, index) => {
    try {
      return { rowNumber: index + 2, valid: true, record: normalizeCsv(row, req.user.id) };
    } catch (error) {
      return {
        rowNumber: index + 2,
        valid: false,
        error:
          error.issues?.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ') ||
          'Invalid row.',
      };
    }
  });
  const job = await ImportJob.create({
    userId: req.user.id,
    filename: String(req.body.filename || 'billing.csv').slice(0, 160),
    totalRows: rows.length,
    successfulRows: rows.filter((row) => row.valid).length,
    rejectedRows: rows.filter((row) => !row.valid).length,
    rows,
    expiresAt: new Date(Date.now() + 30 * 60 * 1000),
  });
  res.status(201).json({
    importId: job.id,
    totalRows: job.totalRows,
    validRows: job.successfulRows,
    rejectedRows: job.rejectedRows,
    rows: rows.map(({ rowNumber, valid, error }) => ({ rowNumber, valid, error })),
  });
});
router.post('/confirm', async (req, res) => {
  const { importId } = z
    .object({ importId: z.string().refine(mongoose.isValidObjectId, 'Invalid import ID.') })
    .parse(req.body);
  const job = await ImportJob.findOne({
    _id: importId,
    userId: req.user.id,
    status: 'previewed',
    expiresAt: { $gt: new Date() },
  });
  if (!job) throw new HttpError(404, 'Import preview not found or expired.');
  let imported = 0;
  let duplicates = 0;
  for (const row of job.rows.filter((item) => item.valid)) {
    try {
      await Expense.create(row.record);
      imported += 1;
    } catch (error) {
      if (error.code === 11000) duplicates += 1;
      else throw error;
    }
  }
  job.status = 'completed';
  job.successfulRows = imported;
  job.duplicateRows = duplicates;
  await job.save();
  res.json({ importId: job.id, imported, rejected: job.rejectedRows, duplicates });
});
router.get('/', async (req, res) =>
  res.json({
    imports: await ImportJob.find({ userId: req.user.id })
      .select('-rows')
      .sort({ createdAt: -1 })
      .limit(50),
  }),
);
router.get('/:id', async (req, res) => {
  const job = await ImportJob.findOne({ _id: req.params.id, userId: req.user.id }).select('-rows');
  if (!job) throw new HttpError(404, 'Import not found.');
  res.json({ import: job });
});

export default router;
