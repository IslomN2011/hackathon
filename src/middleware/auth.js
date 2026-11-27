import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { User } from '../db/models/User.js';
import { AppError } from './errors.js';

export const COOKIE_NAME = 'karvon_token';

export function signToken(user) {
  return jwt.sign(
    { sub: String(user._id), role: user.role },
    config.jwtSecret,
    { expiresIn: '7d' }
  );
}

export function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.cookieSecure,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.cookieSecure,
    path: '/',
  });
}

export async function requireAuth(req, _res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) {
      throw new AppError(401, 'UNAUTHORIZED', "Tizimga kirish talab qilinadi.");
    }

    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret);
    } catch {
      throw new AppError(401, 'UNAUTHORIZED', "Sessiya muddati tugagan. Qayta kiring.");
    }

    const user = await User.findById(payload.sub).select('-passwordHash').lean();
    if (!user) {
      throw new AppError(401, 'UNAUTHORIZED', "Foydalanuvchi topilmadi.");
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(new AppError(403, 'FORBIDDEN', "Bu bo'limga faqat administrator kirishi mumkin."));
  }
  next();
}
