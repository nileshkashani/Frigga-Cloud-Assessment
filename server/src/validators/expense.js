import { z } from 'zod';

export const currencies = ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'];
export const expenseSchema = z.object({
  provider: z.enum(['AWS', 'Azure', 'GCP', 'Other']),
  serviceName: z.string().trim().min(1).max(120),
  category: z.enum(['Compute', 'Storage', 'Database', 'Networking', 'Monitoring', 'Other']),
  amount: z.coerce.number().finite().positive().max(100000000),
  currency: z.enum(currencies),
  billingDate: z.coerce.date(),
  environment: z.enum(['Development', 'Staging', 'Production']),
  projectName: z.string().trim().max(100).optional().default(''),
  resourceId: z.string().trim().max(120).optional().default(''),
  description: z.string().trim().max(500).optional().default(''),
});
export const expenseUpdate = expenseSchema.partial();
export const toExpense = (data, userId) => ({
  ...data,
  userId,
  amountMinor: Math.round(data.amount * 100),
});
