import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, required: true, unique: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    balance: { type: Number, default: 2000000, min: 0 },
    cardNumber: { type: String, required: true, unique: true },
    cardBrand: { type: String, enum: ['humo', 'uzcard'], default: 'humo' },
    cardExpiry: { type: String, default: '12/29' },
    avatarFileId: { type: mongoose.Schema.Types.ObjectId, ref: 'File', default: null },
    documents: {
      passportFrontId: { type: mongoose.Schema.Types.ObjectId, ref: 'File', default: null },
      passportBackId: { type: mongoose.Schema.Types.ObjectId, ref: 'File', default: null },
      incomeFileId: { type: mongoose.Schema.Types.ObjectId, ref: 'File', default: null },
    },
  },
  { timestamps: true }
);

export const User = mongoose.model('User', userSchema);
