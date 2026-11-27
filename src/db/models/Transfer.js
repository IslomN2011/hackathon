import mongoose from 'mongoose';

const transferSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['phone', 'card', 'topup'], required: true },
    targetPhone: { type: String, default: '' },
    operator: { type: String, default: '' },
    targetCard: { type: String, default: '' },
    recipientUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    recipientNameMasked: { type: String, default: '' },
    amount: { type: Number, required: true },
    status: { type: String, enum: ['completed', 'demo'], default: 'demo' },
    idempotencyKey: { type: String, required: true },
  },
  { timestamps: true }
);

transferSchema.index({ userId: 1, idempotencyKey: 1 }, { unique: true });

export const Transfer = mongoose.model('Transfer', transferSchema);
