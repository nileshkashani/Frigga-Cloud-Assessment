import mongoose from 'mongoose';
import { HttpError } from '../middleware/errors.js';

export function validateObjectId(_req, _res, next, id) {
  next(mongoose.isValidObjectId(id) ? undefined : new HttpError(400, 'Invalid resource ID.'));
}
