import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/User.js';
import { config } from '../config/env.js';
import { authenticate } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import { tokenCookie } from '../utils/authCookie.js';

const router = Router();

router.post('/register', async (req, res) => {
  const data = z
    .object({
      name: z.string().trim().min(2).max(80),
      email: z.string().trim().email().max(254),
      password: z.string().min(10).max(128),
    })
    .parse(req.body);
  const email = data.email.toLowerCase();
  if (await User.exists({ email }))
    throw new HttpError(409, 'An account with this email already exists.');
  let user;
  try {
    user = await User.create({
      name: data.name,
      email,
      passwordHash: await bcrypt.hash(data.password, 12),
    });
  } catch (error) {
    if (error.code === 11000)
      throw new HttpError(409, 'An account with this email already exists.');
    throw error;
  }
  const token = jwt.sign({}, config.jwtSecret, { subject: user.id, expiresIn: '7d' });
  res
    .cookie('token', token, tokenCookie)
    .status(201)
    .json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        defaultCurrency: user.defaultCurrency,
      },
    });
});

router.post('/login', async (req, res) => {
  const data = z
    .object({ email: z.string().trim().email(), password: z.string().min(1) })
    .parse(req.body);
  const user = await User.findOne({ email: data.email.toLowerCase() });
  if (!user || !(await bcrypt.compare(data.password, user.passwordHash)))
    throw new HttpError(401, 'Email or password is incorrect.');
  const token = jwt.sign({}, config.jwtSecret, { subject: user.id, expiresIn: '7d' });
  res.cookie('token', token, tokenCookie).json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      defaultCurrency: user.defaultCurrency,
    },
  });
});
router.post('/logout', (_req, res) =>
  res
    .clearCookie('token', { ...tokenCookie, maxAge: undefined })
    .status(204)
    .end(),
);
router.get('/me', authenticate, (req, res) => res.json({ user: req.user }));

export default router;
