import { ZodError } from 'zod';
import multer from 'multer';

export class AppError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function notFoundHandler(_req, res) {
  res.status(404).json({
    ok: false,
    error: { code: 'NOT_FOUND', message: "So'ralgan manzil topilmadi." },
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      ok: false,
      error: { code: err.code, message: err.message },
    });
  }

  if (err instanceof ZodError) {
    const first = err.errors[0];
    return res.status(400).json({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: first?.message || "Kiritilgan ma'lumotlar noto'g'ri.",
      },
    });
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        ok: false,
        error: {
          code: 'FILE_TOO_LARGE',
          message: "Fayl hajmi ruxsat etilgan chegaradan katta.",
        },
      });
    }
    return res.status(400).json({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: "Fayl yuklashda xatolik yuz berdi.",
      },
    });
  }

  if (err?.code === 11000) {
    const keys = Object.keys(err.keyPattern || {});
    if (keys.includes('phone')) {
      return res.status(409).json({
        ok: false,
        error: { code: 'PHONE_TAKEN', message: "Bu telefon raqami allaqachon ro'yxatdan o'tgan." },
      });
    }
    if (keys.includes('idempotencyKey')) {
      return res.status(409).json({
        ok: false,
        error: { code: 'DUPLICATE_REQUEST', message: "Bu amal allaqachon bajarilgan." },
      });
    }
  }

  console.error('Kutilmagan server xatosi:', err);
  return res.status(500).json({
    ok: false,
    error: { code: 'INTERNAL', message: "Ichki server xatosi yuz berdi. Keyinroq urinib ko'ring." },
  });
}
