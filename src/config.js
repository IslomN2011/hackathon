import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';

let jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  if (nodeEnv === 'production') {
    console.error("XATO: NODE_ENV=production holatida JWT_SECRET .env faylida ko'rsatilishi shart.");
    process.exit(1);
  }
  jwtSecret = crypto.randomBytes(32).toString('hex');
  console.warn("OGOHLANTIRISH: JWT_SECRET .env da topilmadi. Development uchun vaqtinchalik kalit yaratildi.");
}

export function buildMongoUri() {
  if (process.env.MONGODB_URI && process.env.MONGODB_URI.trim()) {
    return process.env.MONGODB_URI.trim();
  }

  const host = (process.env.MONGO_HOST || '127.0.0.1:27017').trim();
  const db = (process.env.MONGO_DB || 'karvon').trim();
  const user = (process.env.MONGO_USER || '').trim();
  const password = process.env.MONGO_PASSWORD || '';

  const hasPort = /:\d+$/.test(host);
  const protocol = hasPort ? 'mongodb://' : 'mongodb+srv://';
  const auth = user
    ? `${encodeURIComponent(user)}:${encodeURIComponent(password)}@`
    : '';
  const query = hasPort ? '' : '?retryWrites=true&w=majority';

  return `${protocol}${auth}${host}/${encodeURIComponent(db)}${query}`;
}

const cookieSecureEnv = process.env.COOKIE_SECURE;
const cookieSecure =
  cookieSecureEnv === 'true'
    ? true
    : cookieSecureEnv === 'false'
      ? false
      : nodeEnv === 'production';

const extraImgHosts = (process.env.IMG_HOSTS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

export const config = {
  port: Number(process.env.PORT) || 3000,
  host: process.env.HOST || '0.0.0.0',
  nodeEnv,
  mongoUri: buildMongoUri(),
  dnsServers: (process.env.DNS_SERVERS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  jwtSecret,
  cookieSecure,
  adminPhone: process.env.ADMIN_PHONE || '+998900000000',
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin#2026',
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB) || 1,
  maxStorageMb: Number(process.env.MAX_STORAGE_MB) || 50,
  extraImgHosts,
};
