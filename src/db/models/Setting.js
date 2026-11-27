import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'global' },
    rates: {
      type: Map,
      of: Number,
      default: { '12': 22, '24': 23.5, '36': 25, '48': 26, '60': 27 },
    },
    minDownPaymentPercent: { type: Number, default: 20 },
    maxDownPaymentPercent: { type: Number, default: 70 },
    penaltyDailyPercent: { type: Number, default: 0.05 },
    penaltyMaxPercent: { type: Number, default: 20 },
    transferMinAmount: { type: Number, default: 1000 },
    transferMaxAmount: { type: Number, default: 5000000 },
    transferDailyLimit: { type: Number, default: 20000000 },
  },
  { timestamps: true }
);

export const Setting = mongoose.model('Setting', settingSchema);
