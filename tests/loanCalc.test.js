import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLoanPlan,
  computePenalty,
  enrichLoanView,
  getRateForTerm,
} from '../src/services/loanCalc.js';

test('annuitet jadvali: asosiy qarz yigindisi va oxirgi qoldiq 0', () => {
  const price = 168_000_000;
  const downPayment = 33_600_000;
  const months = 36;
  const annualRate = getRateForTerm(months);

  const plan = calculateLoanPlan({ price, downPayment, months, annualRate });

  assert.equal(plan.principal, price - downPayment);
  assert.equal(plan.schedule.length, months);
  assert.equal(Number.isInteger(plan.monthlyPayment), true);

  const principalSum = plan.schedule.reduce((sum, row) => sum + row.principal, 0);
  assert.equal(principalSum, plan.principal);

  const lastRow = plan.schedule[plan.schedule.length - 1];
  assert.equal(lastRow.balance, 0);

  const totalFromSchedule = plan.schedule.reduce((sum, row) => sum + row.payment, 0);
  assert.equal(plan.totalPayment, totalFromSchedule);
});

test('kechikish jarimasi: kuniga 0.05%, maksimal 20%', () => {
  const pastDue = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
  const item = { payment: 4_000_000, status: 'due', dueDate: pastDue };
  const settings = { penaltyDailyPercent: 0.05, penaltyMaxPercent: 20 };

  const { overdueDays, penalty } = computePenalty(item, settings);
  assert.equal(overdueDays, 10);
  assert.equal(penalty, 20_000);

  const veryOld = new Date(Date.now() - 1000 * 24 * 60 * 60 * 1000);
  const capped = computePenalty({ ...item, dueDate: veryOld }, settings);
  assert.equal(capped.penalty, 800_000);
});

test("muddatidan oldin yopish: qolgan asosiy qarz + joriy oy foizi", () => {
  const plan = calculateLoanPlan({
    price: 100_000_000,
    downPayment: 20_000_000,
    months: 12,
    annualRate: 22,
    startDate: new Date(),
  });
  const enriched = enrichLoanView({ ...plan, status: 'active' }, {});
  assert.equal(
    enriched.earlyPayoffAmount,
    enriched.remainingPrincipal + enriched.nextDueItem.interest
  );
});
