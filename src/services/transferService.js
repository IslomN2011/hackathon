import mongoose from 'mongoose';
import { User } from '../db/models/User.js';
import { Transfer } from '../db/models/Transfer.js';
import { Setting } from '../db/models/Setting.js';
import { AppError } from '../middleware/errors.js';
import { getTashkentDayBounds } from '../utils/dates.js';
import { detectOperator, isValidUzPhone, maskName, normalizePhone } from '../utils/ids.js';
import { isValidLuhn } from '../utils/luhn.js';
import { toIntMoney } from './money.js';

function isTransactionUnsupportedError(err) {
  const msg = String(err?.message || '');
  return (
    err?.code === 20 ||
    /Transaction numbers are only allowed on a replica set/i.test(msg) ||
    /sessions are not supported/i.test(msg)
  );
}

export async function runWithOptionalTransaction(fn) {
  let session;
  try {
    session = await mongoose.startSession();
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } catch (err) {
    if (isTransactionUnsupportedError(err)) {
      return await fn(null);
    }
    throw err;
  } finally {
    if (session) {
      await session.endSession().catch(() => {});
    }
  }
}

export async function getGlobalSettings() {
  let settings = await Setting.findOne({ key: 'global' }).lean();
  if (!settings) {
    settings = await Setting.create({ key: 'global' });
    settings = settings.toObject();
  }
  return settings;
}

async function checkTransferLimits(userId, amount, settings) {
  const min = Number(settings?.transferMinAmount ?? 1000);
  const max = Number(settings?.transferMaxAmount ?? 5000000);
  const dailyMax = Number(settings?.transferDailyLimit ?? 20000000);

  if (amount < min || amount > max) {
    throw new AppError(
      422,
      'LIMIT_EXCEEDED',
      `O'tkazma summasi ${min.toLocaleString('ru-RU')} dan ${max.toLocaleString('ru-RU')} so'mgacha bo'lishi kerak.`
    );
  }

  const { start, end } = getTashkentDayBounds();
  const agg = await Transfer.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        type: { $in: ['phone', 'card'] },
        createdAt: { $gte: start, $lt: end },
      },
    },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);

  const spentToday = agg[0]?.total || 0;
  if (spentToday + amount > dailyMax) {
    throw new AppError(
      422,
      'LIMIT_EXCEEDED',
      `Kunlik o'tkazma limiti (${dailyMax.toLocaleString('ru-RU')} so'm) dan oshib ketdi.`
    );
  }
}

export async function executePhoneTransfer({ userId, phone, operator, amount, idempotencyKey }) {
  const cleanAmount = toIntMoney(amount);
  const normalizedPhone = normalizePhone(phone);
  if (!isValidUzPhone(normalizedPhone)) {
    throw new AppError(400, 'VALIDATION_ERROR', "Telefon raqami +998XXXXXXXXX formatida bo'lishi kerak.");
  }

  const settings = await getGlobalSettings();
  await checkTransferLimits(userId, cleanAmount, settings);

  const detected = detectOperator(normalizedPhone);
  const finalOperator = detected || operator || 'Boshqa operator';

  const existing = await Transfer.findOne({ userId, idempotencyKey }).lean();
  if (existing) {
    throw new AppError(409, 'DUPLICATE_REQUEST', "Bu o'tkazma allaqachon bajarilgan.");
  }

  return await runWithOptionalTransaction(async (session) => {
    const opts = session ? { session } : {};
    const [transfer] = await Transfer.create(
      [
        {
          userId,
          type: 'phone',
          targetPhone: normalizedPhone,
          operator: finalOperator,
          amount: cleanAmount,
          status: 'demo',
          idempotencyKey,
        },
      ],
      opts
    );

    try {
      const updatedUser = await User.findOneAndUpdate(
        { _id: userId, balance: { $gte: cleanAmount } },
        { $inc: { balance: -cleanAmount } },
        { new: true, ...opts }
      ).select('balance');

      if (!updatedUser) {
        throw new AppError(422, 'INSUFFICIENT_FUNDS', "Hisobingizda mablag' yetarli emas.");
      }

      return { transfer, balance: updatedUser.balance };
    } catch (err) {
      if (!session && transfer?._id) {
        await Transfer.deleteOne({ _id: transfer._id }).catch(() => {});
      }
      throw err;
    }
  });
}

export async function executeCardTransfer({ userId, senderCardNumber, targetCardNumber, amount, idempotencyKey }) {
  const cleanAmount = toIntMoney(amount);
  const cleanTarget = String(targetCardNumber || '').replace(/\D/g, '');
  if (!isValidLuhn(cleanTarget)) {
    throw new AppError(400, 'VALIDATION_ERROR', "Karta raqami noto'g'ri (16 ta raqam).");
  }

  if (cleanTarget === senderCardNumber) {
    throw new AppError(422, 'SELF_TRANSFER', "O'z kartangizga pul o'tkazib bo'lmaydi.");
  }

  const settings = await getGlobalSettings();
  await checkTransferLimits(userId, cleanAmount, settings);

  const existing = await Transfer.findOne({ userId, idempotencyKey }).lean();
  if (existing) {
    throw new AppError(409, 'DUPLICATE_REQUEST', "Bu o'tkazma allaqachon bajarilgan.");
  }

  const recipient = await User.findOne({ cardNumber: cleanTarget }).select('_id fullName').lean();

  return await runWithOptionalTransaction(async (session) => {
    const opts = session ? { session } : {};
    const [transfer] = await Transfer.create(
      [
        {
          userId,
          type: 'card',
          targetCard: cleanTarget,
          recipientUserId: recipient?._id || null,
          recipientNameMasked: recipient ? maskName(recipient.fullName) : 'Tashqi karta (demo)',
          amount: cleanAmount,
          status: recipient ? 'completed' : 'demo',
          idempotencyKey,
        },
      ],
      opts
    );

    let debited = false;
    try {
      const updatedSender = await User.findOneAndUpdate(
        { _id: userId, balance: { $gte: cleanAmount } },
        { $inc: { balance: -cleanAmount } },
        { new: true, ...opts }
      ).select('balance');

      if (!updatedSender) {
        throw new AppError(422, 'INSUFFICIENT_FUNDS', "Hisobingizda mablag' yetarli emas.");
      }
      debited = true;

      if (recipient) {
        await User.updateOne(
          { _id: recipient._id },
          { $inc: { balance: cleanAmount } },
          opts
        );
      }

      return {
        transfer,
        balance: updatedSender.balance,
        recipientNameMasked: transfer.recipientNameMasked,
      };
    } catch (err) {
      if (!session) {
        if (debited) {
          await User.updateOne({ _id: userId }, { $inc: { balance: cleanAmount } }).catch(() => {});
        }
        if (transfer?._id) {
          await Transfer.deleteOne({ _id: transfer._id }).catch(() => {});
        }
      }
      throw err;
    }
  });
}
