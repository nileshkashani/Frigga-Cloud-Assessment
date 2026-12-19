import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { config } from '../config/env.js';
import { HttpError } from './errors.js';

export async function authenticate(req, _res, next) {
  try {
    const token = req.cookies?.token || req.headers.authorization?.replace(/^Bearer\s+/i, '');
    if (!token) throw new HttpError(401, 'Authentication required.');
    const payload = jwt.verify(token, config.jwtSecret);
    const user = await User.findById(payload.sub).select('_id name email defaultCurrency');
    if (!user) throw new HttpError(401, 'Session is no longer valid.');
    req.user = user;
    next();
  } catch (error) {
    next(error instanceof HttpError ? error : new HttpError(401, 'Invalid or expired session.'));
  }
}
