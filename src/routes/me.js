import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../db/models/User.js';
import { Loan } from '../db/models/Loan.js';
import { Payment } from '../db/models/Payment.js';
import { Transfer } from '../db/models/Transfer.js';
import { FileModel } from '../db/models/File.js';
import { invalidateStorageCache } from '../db/storage.js';
import { requireAuth } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { storageGuard } from '../middleware/storageGuard.js';
import { AppError } from '../middleware/errors.js';
import { enrichLoanView } from '../services/loanCalc.js';
import { getGlobalSettings } from '../services/transferService.js';
import { maskCard } from '../utils/ids.js';
import { diffDays } from '../utils/dates.js';

const router = express.Router();

router.use(requireAuth);

router.get('/dashboard', async (req, res, next) => {
  try {
    const [loans, payments, transfers, settings] = await Promise.all([
      Loan.find({ userId: req.user._id, status: 'active' }).lean(),
      Payment.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(5).populate('loanId', 'carName').lean(),
      Transfer.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(5).lean(),
      getGlobalSettings(),
    ]);

    const now = new Date();
    let nextPayment = null;

    for (const loan of loans) {
      const enriched = enrichLoanView(loan, settings, now);
      if (enriched.nextDueItem) {
        const candidate = {
          loanId: loan._id,
          carName: loan.carName,
          dueDate: enriched.nextDueItem.dueDate,
          amount: enriched.nextDueItem.payment,
          penalty: enriched.nextDueItem.penalty || 0,
          daysLeft: diffDays(now, enriched.nextDueItem.dueDate),
          isOverdue: enriched.nextDueItem.status === 'overdue',
        };
        if (!nextPayment || new Date(candidate.dueDate) < new Date(nextPayment.dueDate)) {
          nextPayment = candidate;
        }
      }
    }

    const combined = [
      ...payments.map((p) => ({
        id: p._id,
        kind: 'payment',
        title: `Kredit to'lovi: ${p.loanId?.carName || 'Avtomobil'}`,
        amount: -(p.amount + (p.penalty || 0)),
        status: 'completed',
        createdAt: p.createdAt,
      })),
      ...transfers.map((t) => ({
        id: t._id,
        kind: t.type === 'topup' ? 'topup' : 'transfer',
        title:
          t.type === 'topup'
            ? "Hisobni to'ldirish (demo)"
            : t.type === 'phone'
              ? `Telefon to'ldirish: ${t.targetPhone}`
              : `Kartaga o'tkazma: ${t.recipientNameMasked || maskCard(t.targetCard)}`,
        amount: t.type === 'topup' ? t.amount : -t.amount,
        status: t.status,
        createdAt: t.createdAt,
      })),
    ]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5);

    res.json({
      ok: true,
      data: {
        user: {
          ...req.user,
          cardMasked: maskCard(req.user.cardNumber),
        },
        nextPayment,
        recentTransactions: combined,
      },
    });
  } catch (err) {
    next(err);
  }
});

const updateMeSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8, "Yangi parol kamida 8 ta belgidan iborat bo'lishi kerak.").max(100).optional(),
});

router.patch('/', storageGuard('hard'), async (req, res, next) => {
  try {
    const parsed = updateMeSchema.parse(req.body);
    const user = await User.findById(req.user._id);
    if (!user) throw new AppError(404, 'NOT_FOUND', "Foydalanuvchi topilmadi.");

    if (parsed.fullName) {
      user.fullName = parsed.fullName;
    }

    if (parsed.newPassword) {
      if (!parsed.currentPassword) {
        throw new AppError(400, 'VALIDATION_ERROR', "Joriy parolni kiriting.");
      }
      const match = await bcrypt.compare(parsed.currentPassword, user.passwordHash);
      if (!match) {
        throw new AppError(401, 'INVALID_CREDENTIALS', "Joriy parol noto'g'ri.");
      }
      user.passwordHash = await bcrypt.hash(parsed.newPassword, 10);
    }

    await user.save();
    const safeUser = user.toObject();
    delete safeUser.passwordHash;
    res.json({ ok: true, data: { user: safeUser } });
  } catch (err) {
    next(err);
  }
});

const FIELD_TO_KIND = {
  avatar: { kind: 'avatar', userField: 'avatarFileId' },
  passportFront: { kind: 'passport_front', userField: 'documents.passportFrontId' },
  passportBack: { kind: 'passport_back', userField: 'documents.passportBackId' },
  income: { kind: 'income', userField: 'documents.incomeFileId' },
};

router.post(
  '/documents',
  storageGuard('soft'),
  upload.fields([
    { name: 'avatar', maxCount: 1 },
    { name: 'passportFront', maxCount: 1 },
    { name: 'passportBack', maxCount: 1 },
    { name: 'income', maxCount: 1 },
  ]),
  async (req, res, next) => {
    try {
      const filesObj = req.files || {};
      const entries = Object.entries(filesObj).filter(([, arr]) => Array.isArray(arr) && arr.length > 0);
      if (entries.length === 0) {
        throw new AppError(400, 'VALIDATION_ERROR', "Kamida bitta fayl tanlang.");
      }

      const user = await User.findById(req.user._id);
      if (!user) throw new AppError(404, 'NOT_FOUND', "Foydalanuvchi topilmadi.");

      for (const [field, arr] of entries) {
        const meta = FIELD_TO_KIND[field];
        if (!meta) continue;
        const file = arr[0];

        // Avvalgi shu turdagi faylni almashtiramiz (jami 4 tadan oshmasligi uchun)
        await FileModel.deleteMany({ userId: user._id, kind: meta.kind });

        const currentCount = await FileModel.countDocuments({ userId: user._id });
        if (currentCount >= 4) {
          throw new AppError(400, 'VALIDATION_ERROR', "Foydalanuvchida jami 4 tadan ko'p fayl bo'lishi mumkin emas.");
        }

        const saved = await FileModel.create({
          userId: user._id,
          kind: meta.kind,
          originalName: file.originalname || `${meta.kind}.jpg`,
          mimeType: file.mimetype,
          size: file.size,
          data: file.buffer,
        });

        if (field === 'avatar') user.avatarFileId = saved._id;
        else if (field === 'passportFront') user.documents.passportFrontId = saved._id;
        else if (field === 'passportBack') user.documents.passportBackId = saved._id;
        else if (field === 'income') user.documents.incomeFileId = saved._id;
      }

      await user.save();
      invalidateStorageCache();

      const safeUser = user.toObject();
      delete safeUser.passwordHash;
      res.json({ ok: true, data: { user: safeUser } });
    } catch (err) {
      next(err);
    }
  }
);

const topupSchema = z.object({
  amount: z.coerce.number().int().min(10000, "Minimal to'ldirish 10 000 so'm.").max(50000000, "Maksimal to'ldirish 50 000 000 so'm."),
  idempotencyKey: z.string().trim().min(6).max(120),
});

router.post('/topup', storageGuard('hard'), async (req, res, next) => {
  try {
    const parsed = topupSchema.parse(req.body);
    const existing = await Transfer.findOne({ userId: req.user._id, idempotencyKey: parsed.idempotencyKey }).lean();
    if (existing) {
      throw new AppError(409, 'DUPLICATE_REQUEST', "Bu amal allaqachon bajarilgan.");
    }

    const transfer = await Transfer.create({
      userId: req.user._id,
      type: 'topup',
      amount: parsed.amount,
      status: 'demo',
      idempotencyKey: parsed.idempotencyKey,
    });

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $inc: { balance: parsed.amount } },
      { new: true }
    ).select('balance');

    res.status(201).json({
      ok: true,
      data: { transfer, balance: updated.balance },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/transactions', async (req, res, next) => {
  try {
    const type = String(req.query.type || 'all');
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

    const items = [];

    if (type === 'all' || type === 'payments') {
      const payments = await Payment.find({ userId: req.user._id })
        .sort({ createdAt: -1 })
        .limit(100)
        .populate('loanId', 'carName')
        .lean();
      for (const p of payments) {
        items.push({
          id: p._id,
          kind: 'payment',
          title: p.type === 'early_payoff'
            ? `Muddatidan oldin yopish: ${p.loanId?.carName || 'Avtomobil'}`
            : `Kredit to'lovi: ${p.loanId?.carName || 'Avtomobil'}`,
          amount: -(p.amount + (p.penalty || 0)),
          penalty: p.penalty || 0,
          status: 'completed',
          createdAt: p.createdAt,
        });
      }
    }

    if (type === 'all' || type === 'transfers' || type === 'topups') {
      const filter = { userId: req.user._id };
      if (type === 'transfers') filter.type = { $in: ['phone', 'card'] };
      if (type === 'topups') filter.type = 'topup';

      const transfers = await Transfer.find(filter).sort({ createdAt: -1 }).limit(100).lean();
      for (const t of transfers) {
        items.push({
          id: t._id,
          kind: t.type === 'topup' ? 'topup' : 'transfer',
          subType: t.type,
          title:
            t.type === 'topup'
              ? "Hisobni to'ldirish (demo)"
              : t.type === 'phone'
                ? `Telefon to'ldirish: ${t.targetPhone} (${t.operator})`
                : `Kartaga o'tkazma: ${t.recipientNameMasked || maskCard(t.targetCard)}`,
          amount: t.type === 'topup' ? t.amount : -t.amount,
          status: t.status,
          createdAt: t.createdAt,
        });
      }
    }

    items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const total = items.length;
    const paged = items.slice((page - 1) * limit, page * limit);

    res.json({
      ok: true,
      data: {
        items: paged,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
