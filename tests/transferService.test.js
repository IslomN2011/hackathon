import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { User } from '../src/db/models/User.js';
import { Transfer } from '../src/db/models/Transfer.js';
import { Setting } from '../src/db/models/Setting.js';
import { executeCardTransfer, executePhoneTransfer } from '../src/services/transferService.js';
import { generateCardNumber } from '../src/utils/luhn.js';

function setupInMemoryStore(t) {
  const senderId = new mongoose.Types.ObjectId();
  const recipientId = new mongoose.Types.ObjectId();
  const senderCard = generateCardNumber('humo');
  const recipientCard = generateCardNumber('uzcard');

  const users = new Map([
    [String(senderId), { _id: senderId, fullName: 'Azizbek Karimov', balance: 100_000, cardNumber: senderCard }],
    [String(recipientId), { _id: recipientId, fullName: 'Dilnoza Rahimova', balance: 50_000, cardNumber: recipientCard }],
  ]);
  const transfers = [];
  const idemSet = new Set();

  t.mock.method(mongoose, 'startSession', async () => {
    const err = new Error('Transaction numbers are only allowed on a replica set');
    err.code = 20;
    throw err;
  });

  t.mock.method(Setting, 'findOne', () => ({
    lean: async () => ({
      transferMinAmount: 1000,
      transferMaxAmount: 5_000_000,
      transferDailyLimit: 20_000_000,
    }),
  }));

  t.mock.method(Transfer, 'aggregate', async () => [{ total: 0 }]);

  t.mock.method(Transfer, 'findOne', (query) => ({
    lean: async () =>
      transfers.find(
        (tr) => String(tr.userId) === String(query.userId) && tr.idempotencyKey === query.idempotencyKey
      ) || null,
  }));

  t.mock.method(Transfer, 'create', async (docs) => {
    const doc = docs[0];
    const key = `${doc.userId}:${doc.idempotencyKey}`;
    if (idemSet.has(key)) {
      const dup = new Error('Duplicate key');
      dup.code = 11000;
      dup.keyPattern = { idempotencyKey: 1 };
      throw dup;
    }
    idemSet.add(key);
    const saved = { _id: new mongoose.Types.ObjectId(), ...doc };
    transfers.push(saved);
    return [saved];
  });

  t.mock.method(Transfer, 'deleteOne', async ({ _id }) => {
    const idx = transfers.findIndex((tr) => String(tr._id) === String(_id));
    if (idx !== -1) {
      const removed = transfers.splice(idx, 1)[0];
      idemSet.delete(`${removed.userId}:${removed.idempotencyKey}`);
    }
  });

  t.mock.method(User, 'findOne', (query) => ({
    select: () => ({
      lean: async () => {
        for (const u of users.values()) {
          if (u.cardNumber === query.cardNumber) return { ...u };
        }
        return null;
      },
    }),
  }));

  t.mock.method(User, 'findOneAndUpdate', (filter, update) => ({
    select: async () => {
      const u = users.get(String(filter._id));
      if (!u) return null;
      const minBal = filter.balance?.$gte ?? 0;
      if (u.balance < minBal) return null;
      u.balance += update.$inc.balance;
      return { _id: u._id, balance: u.balance };
    },
  }));

  t.mock.method(User, 'updateOne', async (filter, update) => {
    const u = users.get(String(filter._id));
    if (u && update.$inc?.balance) {
      u.balance += update.$inc.balance;
    }
  });

  return { senderId, recipientId, senderCard, recipientCard, users };
}

test("10 ta parallel o'tkazma: balans manfiy bo'lmaydi", async (t) => {
  const { senderId, users } = setupInMemoryStore(t);

  const tasks = Array.from({ length: 10 }, (_, i) =>
    executePhoneTransfer({
      userId: senderId,
      phone: '+998901234567',
      amount: 20_000,
      idempotencyKey: `parallel-${i}`,
    }).then(
      () => ({ ok: true }),
      (err) => ({ ok: false, code: err.code })
    )
  );

  const results = await Promise.all(tasks);
  const succeeded = results.filter((r) => r.ok).length;
  const failed = results.filter((r) => !r.ok && r.code === 'INSUFFICIENT_FUNDS').length;

  assert.equal(succeeded, 5);
  assert.equal(failed, 5);
  assert.equal(users.get(String(senderId)).balance, 0);
});

test('idempotencyKey bir xil bolsa ikki marta yechilmaydi', async (t) => {
  const { senderId, users } = setupInMemoryStore(t);

  await executePhoneTransfer({
    userId: senderId,
    phone: '+998901234567',
    amount: 30_000,
    idempotencyKey: 'same-key-123',
  });

  await assert.rejects(
    () =>
      executePhoneTransfer({
        userId: senderId,
        phone: '+998901234567',
        amount: 30_000,
        idempotencyKey: 'same-key-123',
      }),
    (err) => err.code === 'DUPLICATE_REQUEST'
  );

  assert.equal(users.get(String(senderId)).balance, 70_000);
});

test("kartaga o'tkazma qabul qiluvchi balansini oshiradi", async (t) => {
  const { senderId, recipientId, senderCard, recipientCard, users } = setupInMemoryStore(t);

  const res = await executeCardTransfer({
    userId: senderId,
    senderCardNumber: senderCard,
    targetCardNumber: recipientCard,
    amount: 40_000,
    idempotencyKey: 'card-tr-1',
  });

  assert.equal(res.balance, 60_000);
  assert.equal(users.get(String(recipientId)).balance, 90_000);
});
