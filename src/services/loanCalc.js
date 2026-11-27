import { addDays, diffDays } from '../utils/dates.js';
import { toIntMoney } from './money.js';

export const ALLOWED_TERMS = [12, 24, 36, 48, 60];

export const DEFAULT_RATES = {
  12: 22,
  24: 23.5,
  36: 25,
  48: 26,
  60: 27,
};

export function getRateForTerm(months, rates = DEFAULT_RATES) {
  const key = String(months);
  if (rates && rates[key] !== undefined) return Number(rates[key]);
  if (rates && rates[months] !== undefined) return Number(rates[months]);
  return DEFAULT_RATES[months] ?? 25;
}

export function calculateLoanPlan({
  price,
  downPayment,
  months,
  annualRate,
  startDate = new Date(),
}) {
  const cleanPrice = toIntMoney(price);
  const cleanDown = toIntMoney(downPayment);
  const principal = cleanPrice - cleanDown;

  if (principal <= 0) {
    return {
      price: cleanPrice,
      downPayment: cleanDown,
      principal: 0,
      months,
      annualRate,
      monthlyPayment: 0,
      totalPayment: cleanDown,
      totalInterest: 0,
      schedule: [],
    };
  }

  const r = annualRate / 12 / 100;
  const pow = Math.pow(1 + r, months);
  const exactMonthly = (principal * r * pow) / (pow - 1);
  const monthlyPayment = Math.round(exactMonthly);

  const schedule = [];
  let remaining = principal;
  let totalScheduledPayment = 0;
  let totalInterest = 0;

  for (let i = 1; i <= months; i++) {
    const dueDate = addDays(startDate, i * 30);
    const interest = Math.round(remaining * r);
    let principalPart;
    let payment;

    if (i === months) {
      principalPart = remaining;
      payment = principalPart + interest;
      remaining = 0;
    } else {
      principalPart = monthlyPayment - interest;
      if (principalPart > remaining) {
        principalPart = remaining;
      }
      payment = principalPart + interest;
      remaining -= principalPart;
    }

    totalScheduledPayment += payment;
    totalInterest += interest;

    schedule.push({
      index: i,
      dueDate,
      payment,
      principal: principalPart,
      interest,
      balance: remaining,
      status: 'due',
      paidAt: null,
      paidAmount: 0,
      paidBy: null,
    });
  }

  return {
    price: cleanPrice,
    downPayment: cleanDown,
    principal,
    months,
    annualRate,
    monthlyPayment,
    totalPayment: totalScheduledPayment,
    totalInterest,
    schedule,
  };
}

export function computePenalty(item, settings, now = new Date()) {
  if (!item || item.status === 'paid') return { overdueDays: 0, penalty: 0 };
  const overdueDays = Math.max(0, diffDays(item.dueDate, now));
  if (overdueDays === 0) return { overdueDays: 0, penalty: 0 };

  const dailyPct = Number(settings?.penaltyDailyPercent ?? 0.05) / 100;
  const maxPct = Number(settings?.penaltyMaxPercent ?? 20) / 100;
  const rawPenalty = Math.round(item.payment * dailyPct * overdueDays);
  const maxPenalty = Math.round(item.payment * maxPct);
  return {
    overdueDays,
    penalty: Math.min(rawPenalty, maxPenalty),
  };
}

export function enrichLoanView(loan, settings, now = new Date()) {
  const obj = typeof loan.toObject === 'function' ? loan.toObject() : { ...loan };
  let hasOverdue = false;
  let nextDueItem = null;
  let paidCount = 0;
  let remainingPrincipal = 0;

  const schedule = (obj.schedule || []).map((row) => {
    if (row.status === 'paid') {
      paidCount += 1;
      return { ...row, overdueDays: 0, penalty: 0 };
    }
    remainingPrincipal += row.principal;
    const { overdueDays, penalty } = computePenalty(row, settings, now);
    const computedStatus = overdueDays > 0 ? 'overdue' : 'due';
    if (overdueDays > 0) hasOverdue = true;
    const enriched = {
      ...row,
      status: computedStatus,
      overdueDays,
      penalty,
    };
    if (!nextDueItem) nextDueItem = enriched;
    return enriched;
  });

  const computedStatus =
    obj.status === 'active' && hasOverdue ? 'overdue' : obj.status;

  const earlyPayoffAmount = nextDueItem
    ? remainingPrincipal + nextDueItem.interest + (nextDueItem.penalty || 0)
    : 0;

  return {
    ...obj,
    schedule,
    computedStatus,
    paidCount,
    remainingPrincipal,
    nextDueItem,
    earlyPayoffAmount,
  };
}
