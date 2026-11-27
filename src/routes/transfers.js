import express from 'express';
import { z } from 'zod';
import { User } from '../db/models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { storageGuard } from '../middleware/storageGuard.js';
import { AppError } from '../middleware/errors.js';
import { executeCardTransfer, executePhoneTransfer } from '../services/transferService.js';
import { isValidLuhn } from '../utils/luhn.js';
import { maskName } from '../utils/ids.js';

const router = express.Router();

router.use(requireAuth);

const lookupSchema = z.object({
  cardNumber: z.string().trim(),
});

router.post('/lookup-card', async (req, res, next) => {
  try {
    const { cardNumber } = lookupSchema.parse(req.body);
    const clean = cardNumber.replace(/\D/g, '');
    if (!isValidLuhn(clean)) {
      throw new AppError(400, 'VALIDATION_ERROR', "Karta raqami noto'g'ri.");
    }

    if (clean === req.user.cardNumber) {
      return res.json({
        ok: true,
        data: {
          found: true,
          isSelf: true,
          ownerNameMasked: maskName(req.user.fullName),
        },
      });
    }

    const recipient = await User.findOne({ cardNumber: clean }).select('fullName').lean();
    res.json({
      ok: true,
      data: {
        found: Boolean(recipient),
        isSelf: false,
        ownerNameMasked: recipient ? maskName(recipient.fullName) : 'Tashqi karta (demo)',
      },
    });
  } catch (err) {
    next(err);
  }
});

const phoneTransferSchema = z.object({
  phone: z.string().trim().min(9),
  operator: z.string().trim().max(40).optional(),
  amount: z.coerce.number().int().positive("Summa musbat butun son bo'lishi kerak."),
  idempotencyKey: z.string().trim().min(6).max(120),
});

router.post('/phone', storageGuard('hard'), async (req, res, next) => {
  try {
    const parsed = phoneTransferSchema.parse(req.body);
    const result = await executePhoneTransfer({
      userId: req.user._id,
      phone: parsed.phone,
      operator: parsed.operator,
      amount: parsed.amount,
      idempotencyKey: parsed.idempotencyKey,
    });
    res.status(201).json({ ok: true, data: result });
  } catch (err) {
    next(err);
  }
});

const cardTransferSchema = z.object({
  cardNumber: z.string().trim(),
  amount: z.coerce.number().int().positive("Summa musbat butun son bo'lishi kerak."),
  idempotencyKey: z.string().trim().min(6).max(120),
});

router.post('/card', storageGuard('hard'), async (req, res, next) => {
  try {
    const parsed = cardTransferSchema.parse(req.body);
    const result = await executeCardTransfer({
      userId: req.user._id,
      senderCardNumber: req.user.cardNumber,
      targetCardNumber: parsed.cardNumber,
      amount: parsed.amount,
      idempotencyKey: parsed.idempotencyKey,
    });
    res.status(201).json({ ok: true, data: result });
  } catch (err) {
    next(err);
  }
});

export default router;
