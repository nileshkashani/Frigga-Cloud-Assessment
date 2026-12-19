import mongoose from 'mongoose';

const budgetSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    period: { type: String, required: true, match: /^\d{4}-\d{2}$/ },
    scope: {
      type: String,
      default: 'Overall',
      enum: ['Overall', 'Compute', 'Storage', 'Database', 'Networking', 'Monitoring', 'Other'],
    },
    amountMinor: { type: Number, required: true, min: 1 },
    currency: { type: String, enum: ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'], required: true },
    warningThresholds: { type: [Number], default: [80, 100] },
  },
  { timestamps: true },
);
budgetSchema.index({ userId: 1, period: 1, scope: 1 }, { unique: true });

export default mongoose.model('Budget', budgetSchema);
