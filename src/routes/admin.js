import crypto from 'node:crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../db/models/User.js';
import { Car } from '../db/models/Car.js';
import { Loan } from '../db/models/Loan.js';
import { Payment } from '../db/models/Payment.js';
import { Transfer } from '../db/models/Transfer.js';
import { Message } from '../db/models/Message.js';
import { Setting } from '../db/models/Setting.js';
import { getStorageStats, invalidateStorageCache } from '../db/storage.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errors.js';
import { calculateLoanPlan, enrichLoanView } from '../services/loanCalc.js';
import { getGlobalSettings } from '../services/transferService.js';

const router = express.Router();

router.use(requireAuth, requireAdmin);

router.get('/stats', async (_req, res, next) => {
  try {
    const [usersCount, loans, payments, settings, storage] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      Loan.find().populate('userId', 'fullName phone').lean(),
      Payment.find({
        createdAt: { $gte: new Date(new Date().getFullYear(), new Date().getMonth() - 5, 1) },
      }).lean(),
      getGlobalSettings(),
      getStorageStats(),
    ]);

    const now = new Date();
    let activeLoansCount = 0;
    let totalDebtRemaining = 0;
    let overdueLoansCount = 0;
    const overdueList = [];

    for (const loan of loans) {
      const enriched = enrichLoanView(loan, settings, now);
      if (loan.status === 'active') {
        activeLoansCount += 1;
        totalDebtRemaining += enriched.remainingPrincipal;
        if (enriched.computedStatus === 'overdue') {
          overdueLoansCount += 1;
          overdueList.push({
            id: loan._id,
            carName: loan.carName,
            user: loan.userId,
            overdueDays: enriched.nextDueItem?.overdueDays || 0,
            amountDue: (enriched.nextDueItem?.payment || 0) + (enriched.nextDueItem?.penalty || 0),
          });
        }
      }
    }

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    let thisMonthRevenue = 0;
    const monthlyBuckets = new Map();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyBuckets.set(key, 0);
    }

    for (const p of payments) {
      const total = (p.amount || 0) + (p.penalty || 0);
      const created = new Date(p.createdAt);
      if (created >= monthStart) thisMonthRevenue += total;
      const key = `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyBuckets.has(key)) {
        monthlyBuckets.set(key, monthlyBuckets.get(key) + total);
      }
    }

    const last6MonthsRevenue = Array.from(monthlyBuckets.entries()).map(([month, amount]) => ({
      month,
      amount,
    }));

    res.json({
      ok: true,
      data: {
        usersCount,
        activeLoansCount,
        totalDebtRemaining,
        thisMonthRevenue,
        overdueLoansCount,
        overdueList,
        last6MonthsRevenue,
        storage,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/users', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));

    const filter = {};
    if (q) {
      const safe = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { fullName: { $regex: safe, $options: 'i' } },
        { phone: { $regex: safe, $options: 'i' } },
      ];
    }

    const [users, total, loanCounts] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
      Loan.aggregate([{ $group: { _id: '$userId', count: { $sum: 1 } } }]),
    ]);

    const countMap = new Map(loanCounts.map((c) => [String(c._id), c.count]));
    const items = users.map((u) => ({
      ...u,
      loansCount: countMap.get(String(u._id)) || 0,
    }));

    res.json({
      ok: true,
      data: {
        users: items,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/users/:id', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).lean();
    if (!user) throw new AppError(404, 'NOT_FOUND', "Foydalanuvchi topilmadi.");

    const [loans, transfers, settings] = await Promise.all([
      Loan.find({ userId: user._id }).sort({ createdAt: -1 }).lean(),
      Transfer.find({ userId: user._id }).sort({ createdAt: -1 }).limit(50).lean(),
      getGlobalSettings(),
    ]);

    res.json({
      ok: true,
      data: {
        user,
        loans: loans.map((l) => enrichLoanView(l, settings)),
        transfers,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/users/:id/reset-password', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) throw new AppError(404, 'NOT_FOUND', "Foydalanuvchi topilmadi.");

    const tempPassword = `Krv#${crypto.randomBytes(3).toString('hex')}`;
    user.passwordHash = await bcrypt.hash(tempPassword, 10);
    await user.save();

    res.json({ ok: true, data: { tempPassword } });
  } catch (err) {
    next(err);
  }
});

router.get('/loans', async (req, res, next) => {
  try {
    const statusFilter = String(req.query.status || '').trim();
    const q = String(req.query.q || '').trim();
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));

    const filter = {};
    if (statusFilter && ['pending', 'active', 'closed', 'rejected'].includes(statusFilter)) {
      filter.status = statusFilter;
    }

    const [loans, settings] = await Promise.all([
      Loan.find(filter)
        .sort({ createdAt: -1 })
        .populate('userId', 'fullName phone avatarFileId')
        .lean(),
      getGlobalSettings(),
    ]);

    let enriched = loans.map((l) => enrichLoanView(l, settings));
    if (statusFilter === 'overdue') {
      enriched = enriched.filter((l) => l.computedStatus === 'overdue');
    }
    if (q) {
      const lower = q.toLowerCase();
      enriched = enriched.filter(
        (l) =>
          l.carName?.toLowerCase().includes(lower) ||
          l.userId?.fullName?.toLowerCase().includes(lower) ||
          l.userId?.phone?.includes(lower)
      );
    }

    const total = enriched.length;
    const paged = enriched.slice((page - 1) * limit, page * limit);

    res.json({
      ok: true,
      data: {
        loans: paged,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/loans/:id', async (req, res, next) => {
  try {
    const [loan, settings] = await Promise.all([
      Loan.findById(req.params.id)
        .populate('userId', 'fullName phone avatarFileId')
        .populate('schedule.paidBy', 'fullName phone')
        .lean(),
      getGlobalSettings(),
    ]);
    if (!loan) throw new AppError(404, 'NOT_FOUND', "Kredit topilmadi.");
    res.json({ ok: true, data: { loan: enrichLoanView(loan, settings) } });
  } catch (err) {
    next(err);
  }
});

const loanStatusSchema = z.object({
  status: z.enum(['active', 'rejected']),
  rejectionReason: z.string().trim().max(300).optional(),
});

router.patch('/loans/:id/status', async (req, res, next) => {
  try {
    const parsed = loanStatusSchema.parse(req.body);
    const loan = await Loan.findById(req.params.id);
    if (!loan) throw new AppError(404, 'NOT_FOUND', "Kredit topilmadi.");
    if (loan.status !== 'pending') {
      throw new AppError(409, 'LOAN_NOT_ACTIVE', "Faqat kutilayotgan arizani ko'rib chiqish mumkin.");
    }

    if (parsed.status === 'rejected') {
      loan.status = 'rejected';
      loan.rejectionReason = parsed.rejectionReason || "Administrator tomonidan rad etildi.";
      await loan.save();
    } else {
      const now = new Date();
      const plan = calculateLoanPlan({
        price: loan.price,
        downPayment: loan.downPayment,
        months: loan.months,
        annualRate: loan.annualRate,
        startDate: now,
      });
      loan.status = 'active';
      loan.approvedAt = now;
      loan.schedule = plan.schedule;
      await loan.save();

      if (loan.loanType === 'cash' && loan.principal > 0) {
        await User.updateOne({ _id: loan.userId }, { $inc: { balance: loan.principal } });
      }
    }

    const settings = await getGlobalSettings();
    res.json({ ok: true, data: { loan: enrichLoanView(loan, settings) } });
  } catch (err) {
    next(err);
  }
});

router.get('/payments', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));

    const [payments, total] = await Promise.all([
      Payment.find()
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('userId', 'fullName phone')
        .populate('loanId', 'carName')
        .lean(),
      Payment.countDocuments(),
    ]);

    res.json({
      ok: true,
      data: {
        payments,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/transfers', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));

    const [transfers, total] = await Promise.all([
      Transfer.find()
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('userId', 'fullName phone cardNumber')
        .populate('recipientUserId', 'fullName phone cardNumber')
        .lean(),
      Transfer.countDocuments(),
    ]);

    res.json({
      ok: true,
      data: {
        transfers,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/messages', async (_req, res, next) => {
  try {
    const messages = await Message.find().sort({ createdAt: -1 }).lean();
    res.json({ ok: true, data: { messages } });
  } catch (err) {
    next(err);
  }
});

router.patch('/messages/:id/read', async (req, res, next) => {
  try {
    const msg = await Message.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    ).lean();
    if (!msg) throw new AppError(404, 'NOT_FOUND', "Murojaat topilmadi.");
    res.json({ ok: true, data: { message: msg } });
  } catch (err) {
    next(err);
  }
});

const carSchema = z.object({
  name: z.string().trim().min(2).max(100),
  brand: z.string().trim().min(2).max(60),
  bodyType: z.enum(['sedan', 'hatchback', 'SUV', 'minivan']),
  price: z.coerce.number().int().min(1000000),
  color: z.string().trim().min(2).max(40),
  colorHex: z.string().trim().max(20).optional(),
  year: z.coerce.number().int().min(2000).max(2030).optional(),
  imageUrl: z.string().trim().max(500).optional().default(''),
  imageCredit: z.string().trim().max(200).optional().default(''),
});

router.post('/cars', async (req, res, next) => {
  try {
    const parsed = carSchema.parse(req.body);
    const car = await Car.create(parsed);
    invalidateStorageCache();
    res.status(201).json({ ok: true, data: { car } });
  } catch (err) {
    next(err);
  }
});

router.patch('/cars/:id', async (req, res, next) => {
  try {
    const parsed = carSchema.partial().parse(req.body);
    const car = await Car.findByIdAndUpdate(req.params.id, parsed, { new: true }).lean();
    if (!car) throw new AppError(404, 'NOT_FOUND', "Avtomobil topilmadi.");
    res.json({ ok: true, data: { car } });
  } catch (err) {
    next(err);
  }
});

router.delete('/cars/:id', async (req, res, next) => {
  try {
    const car = await Car.findByIdAndDelete(req.params.id).lean();
    if (!car) throw new AppError(404, 'NOT_FOUND', "Avtomobil topilmadi.");
    invalidateStorageCache();
    res.json({ ok: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});

router.get('/settings', async (_req, res, next) => {
  try {
    const settings = await getGlobalSettings();
    res.json({ ok: true, data: { settings } });
  } catch (err) {
    next(err);
  }
});

const settingsSchema = z.object({
  rates: z.record(z.string(), z.coerce.number().min(1).max(100)).optional(),
  minDownPaymentPercent: z.coerce.number().min(5).max(60).optional(),
  maxDownPaymentPercent: z.coerce.number().min(30).max(90).optional(),
  penaltyDailyPercent: z.coerce.number().min(0).max(5).optional(),
  penaltyMaxPercent: z.coerce.number().min(0).max(100).optional(),
  transferMinAmount: z.coerce.number().int().min(100).optional(),
  transferMaxAmount: z.coerce.number().int().min(1000).optional(),
  transferDailyLimit: z.coerce.number().int().min(1000).optional(),
});

router.patch('/settings', async (req, res, next) => {
  try {
    const parsed = settingsSchema.parse(req.body);
    const settings = await Setting.findOneAndUpdate(
      { key: 'global' },
      { $set: parsed },
      { new: true, upsert: true }
    ).lean();
    res.json({ ok: true, data: { settings } });
  } catch (err) {
    next(err);
  }
});

router.post('/storage/cleanup', async (_req, res, next) => {
  try {
    await Message.deleteMany({ isRead: true });
    invalidateStorageCache();
    const storage = await getStorageStats();
    res.json({ ok: true, data: { storage } });
  } catch (err) {
    next(err);
  }
});

export default router;
