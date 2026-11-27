import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    loanId: { type: mongoose.Schema.Types.ObjectId, ref: 'Loan', required: true },
    scheduleIndex: { type: Number, default: null },
    type: { type: String, enum: ['monthly', 'early_payoff'], default: 'monthly' },
    amount: { type: Number, required: true },
    penalty: { type: Number, default: 0 },
    idempotencyKey: { type: String, required: true },
  },
  { timestamps: true }
);

paymentSchema.index({ userId: 1, idempotencyKey: 1 }, { unique: true });

export const Payment = mongoose.model('Payment', paymentSchema);
