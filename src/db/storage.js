import mongoose from 'mongoose';
import { config } from '../config.js';

let cachedStats = null;
let cacheExpiresAt = 0;

export function invalidateStorageCache() {
  cachedStats = null;
  cacheExpiresAt = 0;
}

export async function getStorageStats() {
  const now = Date.now();
  if (cachedStats && now < cacheExpiresAt) {
    return cachedStats;
  }

  const maxBytes = config.maxStorageMb * 1024 * 1024;
  let usedBytes = 0;

  if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
    const stats = await mongoose.connection.db.stats();
    usedBytes = (stats.dataSize || 0) + (stats.indexSize || 0);
  }

  const percent = maxBytes > 0 ? Math.min(100, Number(((usedBytes / maxBytes) * 100).toFixed(2))) : 0;

  cachedStats = {
    usedBytes,
    maxBytes,
    usedMb: Number((usedBytes / (1024 * 1024)).toFixed(2)),
    maxMb: config.maxStorageMb,
    percent,
    softLimitReached: percent >= 90,
    hardLimitReached: percent >= 100,
  };
  cacheExpiresAt = now + 30_000;
  return cachedStats;
}
