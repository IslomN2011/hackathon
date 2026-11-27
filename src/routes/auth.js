import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../db/models/User.js';
import { FileModel } from '../db/models/File.js';
import { invalidateStorageCache } from '../db/storage.js';
import { authLimiter } from '../middleware/limits.js';
import { upload } from '../middleware/upload.js';
import { storageGuard } from '../middleware/storageGuard.js';
import { clearAuthCookie, requireAuth, setAuthCookie, signToken } from '../middleware/auth.js';
import { AppError } from '../middleware/errors.js';
import { generateUniqueCardNumber } from '../services/cards.js';
import { isValidUzPhone, normalizePhone } from '../utils/ids.js';

const router = express.Router();

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Ism-familiya kamida 2 ta harfdan iborat bo'lishi kerak.").max(100),
  phone: z.string().trim().min(9, "Telefon raqami noto'g'ri."),
  password: z.string().min(8, "Parol kamida 8 ta belgidan iborat bo'lishi kerak.").max(100),
});

const loginSchema = z.object({
  phone: z.string().trim().min(9, "Telefon raqami noto'g'ri."),
  password: z.string().min(1, "Parolni kiriting."),
});

router.post(
  '/register',
  authLimiter,
  storageGuard('soft'),
  upload.single('avatar'),
  async (req, res, next) => {
    try {
      const parsed = registerSchema.parse(req.body);
      const phone = normalizePhone(parsed.phone);
      if (!isValidUzPhone(phone)) {
        throw new AppError(400, 'VALIDATION_ERROR', "Telefon raqami +998XXXXXXXXX formatida bo'lishi kerak.");
      }

      const existing = await User.exists({ phone });
      if (existing) {
        throw new AppError(409, 'PHONE_TAKEN', "Bu telefon raqami allaqachon ro'yxatdan o'tgan.");
      }

      const passwordHash = await bcrypt.hash(parsed.password, 10);
      const cardNumber = await generateUniqueCardNumber('humo');

      const user = await User.create({
        fullName: parsed.fullName,
        phone,
        passwordHash,
        role: 'user',
        balance: 2000000,
        cardNumber,
        cardBrand: 'humo',
        cardExpiry: '12/29',
      });

      if (req.file) {
        const fileDoc = await FileModel.create({
          userId: user._id,
          kind: 'avatar',
          originalName: req.file.originalname || 'avatar.jpg',
          mimeType: req.file.mimetype,
          size: req.file.size,
          data: req.file.buffer,
        });
        user.avatarFileId = fileDoc._id;
        await user.save();
        invalidateStorageCache();
      }

      const token = signToken(user);
      setAuthCookie(res, token);

      const safeUser = user.toObject();
      delete safeUser.passwordHash;

      res.status(201).json({ ok: true, data: { user: safeUser } });
    } catch (err) {
      next(err);
    }
  }
);

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.parse(req.body);
    const phone = normalizePhone(parsed.phone);

    const user = await User.findOne({ phone });
    if (!user) {
      throw new AppError(401, 'INVALID_CREDENTIALS', "Telefon raqami yoki parol noto'g'ri.");
    }

    const match = await bcrypt.compare(parsed.password, user.passwordHash);
    if (!match) {
      throw new AppError(401, 'INVALID_CREDENTIALS', "Telefon raqami yoki parol noto'g'ri.");
    }

    const token = signToken(user);
    setAuthCookie(res, token);

    const safeUser = user.toObject();
    delete safeUser.passwordHash;

    res.json({ ok: true, data: { user: safeUser } });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true, data: { loggedOut: true } });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ ok: true, data: { user: req.user } });
});

export default router;
