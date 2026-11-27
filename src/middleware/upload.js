import multer from 'multer';
import { config } from '../config.js';
import { AppError } from './errors.js';

const ALLOWED_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.maxUploadMb * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      return cb(
        new AppError(
          415,
          'FILE_TYPE_NOT_ALLOWED',
          "Faqat jpg, png, webp yoki pdf formatdagi fayllar qabul qilinadi."
        )
      );
    }
    cb(null, true);
  },
});
