import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    provider: { type: String, enum: ['AWS', 'Azure', 'GCP', 'Other'], required: true },
    serviceName: { type: String, required: true, trim: true, maxlength: 120 },
    category: {
      type: String,
      enum: ['Compute', 'Storage', 'Database', 'Networking', 'Monitoring', 'Other'],
      required: true,
    },
    amountMinor: { type: Number, required: true, min: 1 },
    currency: { type: String, enum: ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'], required: true },
    billingDate: { type: Date, required: true },
    environment: { type: String, enum: ['Development', 'Staging', 'Production'], required: true },
    projectName: { type: String, trim: true, maxlength: 100, default: '' },
    resourceId: { type: String, trim: true, maxlength: 120, default: '' },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    fingerprint: { type: String },
  },
  { timestamps: true },
);
expenseSchema.index({ userId: 1, billingDate: -1 });
expenseSchema.index(
  { userId: 1, fingerprint: 1 },
  { unique: true, partialFilterExpression: { fingerprint: { $type: 'string' } } },
);

export default mongoose.model('Expense', expenseSchema);
