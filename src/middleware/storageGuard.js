import { getStorageStats } from '../db/storage.js';
import { AppError } from './errors.js';

export function storageGuard(mode = 'hard') {
  return async (_req, _res, next) => {
    try {
      const stats = await getStorageStats();
      if (stats.hardLimitReached) {
        throw new AppError(
          507,
          'STORAGE_LIMIT_EXCEEDED',
          "Ma'lumotlar ombori to'lgan (50 MB). Hozircha faqat o'qish mumkin."
        );
      }
      if (mode === 'soft' && stats.softLimitReached) {
        throw new AppError(
          507,
          'STORAGE_LIMIT_EXCEEDED',
          "Ma'lumotlar ombori 90% dan oshdi. Yangi ro'yxatdan o'tish, fayl yuklash va murojaat yuborish vaqtincha to'xtatilgan."
        );
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}
