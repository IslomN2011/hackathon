import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: {
      type: String,
      enum: ['avatar', 'passport_front', 'passport_back', 'income'],
      required: true,
    },
    originalName: { type: String, default: 'file' },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true }
);

export const FileModel = mongoose.model('File', fileSchema);
