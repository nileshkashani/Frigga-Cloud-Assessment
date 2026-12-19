import mongoose from 'mongoose';

const importJobSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    filename: { type: String, required: true, maxlength: 160 },
    status: { type: String, enum: ['previewed', 'completed', 'expired'], default: 'previewed' },
    totalRows: { type: Number, default: 0 },
    successfulRows: { type: Number, default: 0 },
    rejectedRows: { type: Number, default: 0 },
    duplicateRows: { type: Number, default: 0 },
    rows: { type: [mongoose.Schema.Types.Mixed], default: [] },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true },
);

export default mongoose.model('ImportJob', importJobSchema);
