import { HttpError } from '../middleware/errors.js';

export function periodBounds(period) {
  if (!/^\d{4}-\d{2}$/.test(period)) throw new HttpError(400, 'Period must use YYYY-MM format.');
  const [year, month] = period.split('-').map(Number);
  if (month < 1 || month > 12) throw new HttpError(400, 'Period month must be between 01 and 12.');
  return {
    start: new Date(Date.UTC(year, month - 1, 1)),
    end: new Date(Date.UTC(year, month, 1)),
    days: new Date(Date.UTC(year, month, 0)).getUTCDate(),
  };
}
