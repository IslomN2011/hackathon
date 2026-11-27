import express from 'express';
import { z } from 'zod';
import { Car } from '../db/models/Car.js';
import { Loan } from '../db/models/Loan.js';
import { Payment } from '../db/models/Payment.js';
import { User } from '../db/models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { storageGuard } from '../middleware/storageGuard.js';
import { AppError } from '../middleware/errors.js';
import {
  ALLOWED_TERMS,
  calculateLoanPlan,
  computePenalty,
  enrichLoanView,
  getRateForTerm,
} from '../services/loanCalc.js';
import { getGlobalSettings, runWithOptionalTransaction } from '../services/transferService.js';

const router = express.Router();

router.use(requireAuth);

const applySchema = z.object({
  loanType: z.enum(['car', 'cash']).optional().default('car'),
  carId: z.string().optional(),
  amount: z.coerce.number().int().optional(),
  downPayment: z.coerce.number().int().min(0).optional().default(0),
  purpose: z.string().trim().max(200).optional().default(''),
  months: z.coerce.number().refine((m) => ALLOWED_TERMS.includes(m), {
    message: "Muddat faqat 12, 24, 36, 48 yoki 60 oy bo'lishi mumkin.",
  }),
});

router.post('/apply', storageGuard('hard'), async (req, res, next) => {
  try {
    const parsed = applySchema.parse(req.body);
    const settings = await getGlobalSettings();
    const annualRate = getRateForTerm(parsed.months, settings.rates);

    if (parsed.loanType === 'cash') {
      const cashAmount = parsed.amount || 0;
      if (cashAmount < 5_000_000 || cashAmount > 200_000_000) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          "Pul krediti summasi 5 000 000 dan 200 000 000 so'mgacha bo'lishi kerak."
        );
      }

      const plan = calculateLoanPlan({
        price: cashAmount,
        downPayment: 0,
        months: parsed.months,
        annualRate,
      });

      const loan = await Loan.create({
        userId: req.user._id,
        loanType: 'cash',
        carId: null,
        carName: parsed.purpose ? `Pul krediti (${parsed.purpose})` : 'Pul krediti',
        purpose: parsed.purpose,
        price: plan.price,
        downPayment: 0,
        principal: plan.principal,
        months: plan.months,
        annualRate: plan.annualRate,
        monthlyPayment: plan.monthlyPayment,
        totalPayment: plan.totalPayment,
        totalInterest: plan.totalInterest,
        status: 'pending',
        schedule: [],
      });

      return res.status(201).json({ ok: true, data: { loan } });
    }

    if (!parsed.carId) {
      throw new AppError(400, 'VALIDATION_ERROR', "Avtomobilni tanlang.");
    }

    const car = await Car.findById(parsed.carId).lean();
    if (!car || !car.isActive) {
      throw new AppError(404, 'NOT_FOUND', "Avtomobil topilmadi.");
    }

    const minPct = Number(settings.minDownPaymentPercent ?? 20);
    const maxPct = Number(settings.maxDownPaymentPercent ?? 70);
    const minDown = Math.round((car.price * minPct) / 100);
    const maxDown = Math.round((car.price * maxPct) / 100);

    if (parsed.downPayment < minDown) {
      throw new AppError(
        422,
        'DOWN_PAYMENT_TOO_LOW',
        `Boshlang'ich to'lov kamida ${minPct}% (${minDown.toLocaleString('ru-RU')} so'm) bo'lishi kerak.`
      );
    }
    if (parsed.downPayment > maxDown) {
      throw new AppError(400, 'VALIDATION_ERROR', `Boshlang'ich to'lov ko'pi bilan ${maxPct}% bo'lishi mumkin.`);
    }

    const plan = calculateLoanPlan({
      price: car.price,
      downPayment: parsed.downPayment,
      months: parsed.months,
      annualRate,
    });

    const loan = await Loan.create({
      userId: req.user._id,
      loanType: 'car',
      carId: car._id,
      carName: car.name,
      purpose: parsed.purpose,
      price: plan.price,
      downPayment: plan.downPayment,
      principal: plan.principal,
      months: plan.months,
      annualRate: plan.annualRate,
      monthlyPayment: plan.monthlyPayment,
      totalPayment: plan.totalPayment,
      totalInterest: plan.totalInterest,
      status: 'pending',
      schedule: [],
    });

    res.status(201).json({ ok: true, data: { loan } });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const [loans, settings] = await Promise.all([
      Loan.find({ userId: req.user._id }).sort({ createdAt: -1 }).populate('carId', 'name bodyType color imageUrl').lean(),
      getGlobalSettings(),
    ]);

    const enriched = loans.map((l) => enrichLoanView(l, settings));
    res.json({ ok: true, data: { loans: enriched } });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const loan = await Loan.findById(req.params.id).populate('carId', 'name bodyType color imageUrl').lean();
    if (!loan) throw new AppError(404, 'NOT_FOUND', "Kredit topilmadi.");
    if (String(loan.userId) !== String(req.user._id) && req.user.role !== 'admin') {
      throw new AppError(403, 'FORBIDDEN', "Bu kreditni ko'rish huquqingiz yo'q.");
    }

    const settings = await getGlobalSettings();
    res.json({ ok: true, data: { loan: enrichLoanView(loan, settings) } });
  } catch (err) {
    next(err);
  }
});

const paySchema = z.object({
  idempotencyKey: z.string().trim().min(6).max(120),
});

router.post('/:id/pay', storageGuard('hard'), async (req, res, next) => {
  try {
    const { idempotencyKey } = paySchema.parse(req.body);
    const existing = await Payment.findOne({ userId: req.user._id, idempotencyKey }).lean();
    if (existing) {
      throw new AppError(409, 'DUPLICATE_REQUEST', "Bu to'lov allaqachon bajarilgan.");
    }

    const settings = await getGlobalSettings();

    const result = await runWithOptionalTransaction(async (session) => {
      const opts = session ? { session } : {};
      const loan = await Loan.findById(req.params.id, null, opts);
      if (!loan) throw new AppError(404, 'NOT_FOUND', "Kredit topilmadi.");
      if (String(loan.userId) !== String(req.user._id)) {
        throw new AppError(403, 'FORBIDDEN', "Bu kredit sizga tegishli emas.");
      }
      if (loan.status !== 'active') {
        throw new AppError(409, 'LOAN_NOT_ACTIVE', "Faqat faol kreditni to'lash mumkin.");
      }

      const nextIdx = loan.schedule.findIndex((s) => s.status !== 'paid');
      if (nextIdx === -1) {
        throw new AppError(409, 'LOAN_NOT_ACTIVE', "Kredit allaqachon to'liq yopilgan.");
      }

      const item = loan.schedule[nextIdx];
      const { penalty } = computePenalty(item, settings, new Date());
      const totalDue = item.payment + penalty;

      const [paymentDoc] = await Payment.create(
        [
          {
            userId: req.user._id,
            loanId: loan._id,
            scheduleIndex: item.index,
            type: 'monthly',
            amount: item.payment,
            penalty,
            idempotencyKey,
          },
        ],
        opts
      );

      let debited = false;
      try {
        const updatedUser = await User.findOneAndUpdate(
          { _id: req.user._id, balance: { $gte: totalDue } },
          { $inc: { balance: -totalDue } },
          { new: true, ...opts }
        ).select('balance');

        if (!updatedUser) {
          throw new AppError(422, 'INSUFFICIENT_FUNDS', "Hisobingizda mablag' yetarli emas.");
        }
        debited = true;

        item.status = 'paid';
        item.paidAt = new Date();
        item.paidAmount = totalDue;
        item.paidBy = req.user._id;

        const allPaid = loan.schedule.every((s) => s.status === 'paid');
        if (allPaid) {
          loan.status = 'closed';
          loan.closedAt = new Date();
        }
        await loan.save(opts);

        return {
          payment: paymentDoc,
          loan: enrichLoanView(loan, settings),
          balance: updatedUser.balance,
          totalPaid: totalDue,
        };
      } catch (err) {
        if (!session) {
          if (debited) {
            await User.updateOne({ _id: req.user._id }, { $inc: { balance: totalDue } }).catch(() => {});
          }
          if (paymentDoc?._id) {
            await Payment.deleteOne({ _id: paymentDoc._id }).catch(() => {});
          }
        }
        throw err;
      }
    });

    res.status(201).json({ ok: true, data: result });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/close', storageGuard('hard'), async (req, res, next) => {
  try {
    const { idempotencyKey } = paySchema.parse(req.body);
    const existing = await Payment.findOne({ userId: req.user._id, idempotencyKey }).lean();
    if (existing) {
      throw new AppError(409, 'DUPLICATE_REQUEST', "Bu amal allaqachon bajarilgan.");
    }

    const settings = await getGlobalSettings();

    const result = await runWithOptionalTransaction(async (session) => {
      const opts = session ? { session } : {};
      const loan = await Loan.findById(req.params.id, null, opts);
      if (!loan) throw new AppError(404, 'NOT_FOUND', "Kredit topilmadi.");
      if (String(loan.userId) !== String(req.user._id)) {
        throw new AppError(403, 'FORBIDDEN', "Bu kredit sizga tegishli emas.");
      }
      if (loan.status !== 'active') {
        throw new AppError(409, 'LOAN_NOT_ACTIVE', "Faqat faol kreditni muddatidan oldin yopish mumkin.");
      }

      const enriched = enrichLoanView(loan, settings, new Date());
      const payoffAmount = enriched.earlyPayoffAmount;
      const penalty = enriched.nextDueItem?.penalty || 0;

      const [paymentDoc] = await Payment.create(
        [
          {
            userId: req.user._id,
            loanId: loan._id,
            scheduleIndex: null,
            type: 'early_payoff',
            amount: payoffAmount - penalty,
            penalty,
            idempotencyKey,
          },
        ],
        opts
      );

      let debited = false;
      try {
        const updatedUser = await User.findOneAndUpdate(
          { _id: req.user._id, balance: { $gte: payoffAmount } },
          { $inc: { balance: -payoffAmount } },
          { new: true, ...opts }
        ).select('balance');

        if (!updatedUser) {
          throw new AppError(422, 'INSUFFICIENT_FUNDS', "Hisobingizda mablag' yetarli emas.");
        }
        debited = true;

        const now = new Date();
        let firstUnpaidMarked = false;
        for (const item of loan.schedule) {
          if (item.status !== 'paid') {
            item.status = 'paid';
            item.paidAt = now;
            item.paidAmount = !firstUnpaidMarked ? payoffAmount : 0;
            item.paidBy = req.user._id;
            firstUnpaidMarked = true;
          }
        }
        loan.status = 'closed';
        loan.closedAt = now;
        await loan.save(opts);

        return {
          payment: paymentDoc,
          loan: enrichLoanView(loan, settings),
          balance: updatedUser.balance,
          totalPaid: payoffAmount,
        };
      } catch (err) {
        if (!session) {
          if (debited) {
            await User.updateOne({ _id: req.user._id }, { $inc: { balance: payoffAmount } }).catch(() => {});
          }
          if (paymentDoc?._id) {
            await Payment.deleteOne({ _id: paymentDoc._id }).catch(() => {});
          }
        }
        throw err;
      }
    });

    res.status(201).json({ ok: true, data: result });
  } catch (err) {
    next(err);
  }
});

export default router;
