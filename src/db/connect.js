import dns from 'node:dns';
import mongoose from 'mongoose';
import { config } from '../config.js';

export function explainMongoError(err) {
  const msg = String(err?.message || '');
  const code = err?.code;

  if (code === 18 || code === 8000 || /auth/i.test(msg)) {
    return "MongoDB ga ulanib bo'lmadi: login yoki parol noto'g'ri (.env ni tekshiring).";
  }
  if (/invalid scheme|enotfound|querysrv/i.test(msg)) {
    return "MongoDB ga ulanib bo'lmadi: manzil noto'g'ri yoki DNS/internet muammosi (.env dagi MONGODB_URI/MONGO_HOST ni tekshiring).";
  }
  if (/server selection|timed out|econnrefused|etimedout/i.test(msg)) {
    return "MongoDB ga ulanib bo'lmadi: server ishlamayapti, IP ruxsat etilmagan yoki internet aloqasi yo'q.";
  }
  return `MongoDB ga ulanib bo'lmadi: ${msg || "noma'lum xato"}`;
}

export async function connectDB() {
  if (config.dnsServers.length > 0) {
    dns.setServers(config.dnsServers);
  }

  try {
    await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 8000,
    });
  } catch (err) {
    throw new Error(explainMongoError(err));
  }
}
