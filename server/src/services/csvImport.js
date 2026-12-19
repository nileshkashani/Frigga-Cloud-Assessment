import { expenseSchema, toExpense } from '../validators/expense.js';

export const csvFields = [
  'provider',
  'serviceName',
  'category',
  'amount',
  'currency',
  'billingDate',
  'environment',
];
export function normalizeCsv(row, userId) {
  const data = expenseSchema.parse(row);
  const fingerprint = [
    userId,
    data.provider,
    data.serviceName.toLowerCase(),
    data.billingDate.toISOString().slice(0, 10),
    Math.round(data.amount * 100),
    data.currency,
  ].join('|');
  return { ...toExpense(data, userId), fingerprint };
}
