import { Router } from 'express';
import { z } from 'zod';
import User from '../models/User.js';
import { currencies } from '../validators/expense.js';

const router = Router();
router.get('/', (req, res) =>
  res.json({
    settings: {
      name: req.user.name,
      email: req.user.email,
      defaultCurrency: req.user.defaultCurrency,
    },
  }),
);
router.patch('/', async (req, res) => {
  const data = z
    .object({
      name: z.string().trim().min(2).max(80).optional(),
      defaultCurrency: z.enum(currencies).optional(),
    })
    .parse(req.body);
  const user = await User.findByIdAndUpdate(req.user.id, data, {
    returnDocument: 'after',
    runValidators: true,
  }).select('name email defaultCurrency');
  res.json({ settings: user });
});

export default router;
