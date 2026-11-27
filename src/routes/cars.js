import express from 'express';
import { z } from 'zod';
import { Car } from '../db/models/Car.js';
import { AppError } from '../middleware/errors.js';
import { ALLOWED_TERMS, calculateLoanPlan, getRateForTerm } from '../services/loanCalc.js';
import { getGlobalSettings } from '../services/transferService.js';

const router = express.Router();

router.get('/cars', async (req, res, next) => {
  try {
    const { bodyType, minPrice, maxPrice, q, sort } = req.query;
    const filter = { isActive: true };

    if (bodyType && ['sedan', 'hatchback', 'SUV', 'minivan'].includes(String(bodyType))) {
      filter.bodyType = String(bodyType);
    }
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice && Number.isFinite(Number(minPrice))) filter.price.$gte = Number(minPrice);
      if (maxPrice && Number.isFinite(Number(maxPrice))) filter.price.$lte = Number(maxPrice);
    }
    if (q && String(q).trim()) {
      const safe = String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: safe, $options: 'i' } },
        { brand: { $regex: safe, $options: 'i' } },
      ];
    }

    let sortObj = { price: 1 };
    if (sort === 'price_desc') sortObj = { price: -1 };
    else if (sort === 'name') sortObj = { name: 1 };

    const [cars, settings] = await Promise.all([
      Car.find(filter).sort(sortObj).lean(),
      getGlobalSettings(),
    ]);

    const rate60 = getRateForTerm(60, settings.rates);
    const minDownPct = Number(settings.minDownPaymentPercent ?? 20) / 100;

    const enriched = cars.map((car) => {
      const plan = calculateLoanPlan({
        price: car.price,
        downPayment: Math.round(car.price * minDownPct),
        months: 60,
        annualRate: rate60,
      });
      return {
        ...car,
        minMonthly: plan.monthlyPayment,
      };
    });

    res.json({ ok: true, data: { cars: enriched } });
  } catch (err) {
    next(err);
  }
});

router.get('/cars/:id', async (req, res, next) => {
  try {
    const car = await Car.findById(req.params.id).lean();
    if (!car) {
      throw new AppError(404, 'NOT_FOUND', "Avtomobil topilmadi.");
    }
    res.json({ ok: true, data: { car } });
  } catch (err) {
    next(err);
  }
});

router.get('/settings/public', async (_req, res, next) => {
  try {
    const settings = await getGlobalSettings();
    res.json({
      ok: true,
      data: {
        rates: settings.rates,
        minDownPaymentPercent: settings.minDownPaymentPercent,
        maxDownPaymentPercent: settings.maxDownPaymentPercent,
        penaltyDailyPercent: settings.penaltyDailyPercent,
        penaltyMaxPercent: settings.penaltyMaxPercent,
        transferMinAmount: settings.transferMinAmount,
        transferMaxAmount: settings.transferMaxAmount,
        transferDailyLimit: settings.transferDailyLimit,
      },
    });
  } catch (err) {
    next(err);
  }
});

const calcSchema = z.object({
  loanType: z.enum(['car', 'cash']).optional().default('car'),
  carId: z.string().optional(),
  price: z.coerce.number().positive("Summa musbat bo'lishi kerak.").optional(),
  downPayment: z.coerce.number().min(0, "Boshlang'ich to'lov manfiy bo'lishi mumkin emas.").default(0),
  months: z.coerce.number().refine((m) => ALLOWED_TERMS.includes(m), {
    message: "Muddat faqat 12, 24, 36, 48 yoki 60 oy bo'lishi mumkin.",
  }),
});

router.post('/calc', async (req, res, next) => {
  try {
    const parsed = calcSchema.parse(req.body);
    let price = parsed.price;

    if (parsed.loanType === 'car' && parsed.carId) {
      const car = await Car.findById(parsed.carId).lean();
      if (!car) throw new AppError(404, 'NOT_FOUND', "Avtomobil topilmadi.");
      price = car.price;
    }

    if (!price || price <= 0) {
      throw new AppError(400, 'VALIDATION_ERROR', "Summa ko'rsatilishi shart.");
    }

    const settings = await getGlobalSettings();
    let downPayment = parsed.downPayment;

    if (parsed.loanType === 'cash') {
      downPayment = 0;
    } else {
      const minPct = Number(settings.minDownPaymentPercent ?? 20);
      const maxPct = Number(settings.maxDownPaymentPercent ?? 70);
      const minDown = Math.round((price * minPct) / 100);
      const maxDown = Math.round((price * maxPct) / 100);

      if (downPayment < minDown) {
        throw new AppError(
          422,
          'DOWN_PAYMENT_TOO_LOW',
          `Boshlang'ich to'lov kamida ${minPct}% (${minDown.toLocaleString('ru-RU')} so'm) bo'lishi kerak.`
        );
      }
      if (downPayment > maxDown) {
        throw new AppError(
          400,
          'VALIDATION_ERROR',
          `Boshlang'ich to'lov ko'pi bilan ${maxPct}% (${maxDown.toLocaleString('ru-RU')} so'm) bo'lishi mumkin.`
        );
      }
    }

    const annualRate = getRateForTerm(parsed.months, settings.rates);
    const plan = calculateLoanPlan({
      price,
      downPayment,
      months: parsed.months,
      annualRate,
    });

    res.json({ ok: true, data: plan });
  } catch (err) {
    next(err);
  }
});

export default router;
