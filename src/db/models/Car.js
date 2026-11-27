import mongoose from 'mongoose';

const carSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    brand: { type: String, required: true, trim: true },
    bodyType: {
      type: String,
      enum: ['sedan', 'hatchback', 'SUV', 'minivan'],
      required: true,
    },
    price: { type: Number, required: true, min: 1000000 },
    color: { type: String, required: true, trim: true },
    colorHex: { type: String, default: '#10201C' },
    year: { type: Number, default: 2025 },
    imageUrl: { type: String, default: '' },
    imageCredit: { type: String, default: '' },
    imageAuthor: { type: String, default: '' },
    imageLicense: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Car = mongoose.model('Car', carSchema);
