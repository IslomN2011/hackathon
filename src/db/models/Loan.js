import mongoose from 'mongoose';

const scheduleItemSchema = new mongoose.Schema(
  {
    index: { type: Number, required: true },
    dueDate: { type: Date, required: true },
    payment: { type: Number, required: true },
    principal: { type: Number, required: true },
    interest: { type: Number, required: true },
    balance: { type: Number, required: true },
    status: { type: String, enum: ['due', 'paid'], default: 'due' },
    paidAt: { type: Date, default: null },
    paidAmount: { type: Number, default: 0 },
    paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { _id: false }
);

const loanSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    carId: { type: mongoose.Schema.Types.ObjectId, ref: 'Car', required: true },
    carName: { type: String, required: true },
    price: { type: Number, required: true },
    downPayment: { type: Number, required: true },
    principal: { type: Number, required: true },
    months: { type: Number, required: true },
    annualRate: { type: Number, required: true },
    monthlyPayment: { type: Number, required: true },
    totalPayment: { type: Number, required: true },
    totalInterest: { type: Number, required: true },
    status: {
      type: String,
      enum: ['pending', 'active', 'closed', 'rejected'],
      default: 'pending',
      index: true,
    },
    rejectionReason: { type: String, default: '' },
    approvedAt: { type: Date, default: null },
    closedAt: { type: Date, default: null },
    schedule: { type: [scheduleItemSchema], default: [] },
  },
  { timestamps: true }
);

export const Loan = mongoose.model('Loan', loanSchema);
