import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { User } from '../src/db/models/User.js';
import { COOKIE_NAME, requireAdmin, requireAuth, signToken } from '../src/middleware/auth.js';

test("parol bcryptjs heshida saqlanadi va foydalanuvchi API da qaytmaydi", async (t) => {
  const hash = await bcrypt.hash('Demo#2026', 10);
  assert.match(hash, /^\$2[ab]\$10\$/);
  assert.notEqual(hash, 'Demo#2026');

  const fakeUser = {
    _id: '65f000000000000000000001',
    fullName: 'Azizbek Karimov',
    phone: '+998901111111',
    role: 'user',
    balance: 2_000_000,
  };

  let selectArg = '';
  t.mock.method(User, 'findById', () => ({
    select: (arg) => {
      selectArg = arg;
      return { lean: async () => fakeUser };
    },
  }));

  const token = signToken(fakeUser);
  const req = { cookies: { [COOKIE_NAME]: token } };
  let nextErr = null;
  await requireAuth(req, {}, (err) => {
    nextErr = err;
  });

  assert.equal(nextErr, undefined);
  assert.equal(selectArg, '-passwordHash');
  assert.equal(req.user.passwordHash, undefined);
});

test("admin API oddiy foydalanuvchiga 403 FORBIDDEN qaytaradi", () => {
  const reqUser = { user: { role: 'user' } };
  let errUser = null;
  requireAdmin(reqUser, {}, (err) => {
    errUser = err;
  });
  assert.equal(errUser?.status, 403);
  assert.equal(errUser?.code, 'FORBIDDEN');

  const reqAdmin = { user: { role: 'admin' } };
  let errAdmin = null;
  requireAdmin(reqAdmin, {}, (err) => {
    errAdmin = err;
  });
  assert.equal(errAdmin, undefined);
});
