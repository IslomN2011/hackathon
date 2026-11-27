import express from 'express';
import { FileModel } from '../db/models/File.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errors.js';

const router = express.Router();

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const file = await FileModel.findById(req.params.id);
    if (!file) {
      throw new AppError(404, 'NOT_FOUND', "Fayl topilmadi.");
    }

    const isOwner = String(file.userId) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      throw new AppError(403, 'FORBIDDEN', "Bu faylni ko'rish huquqingiz yo'q.");
    }

    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'");
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.send(file.data);
  } catch (err) {
    next(err);
  }
});

export default router;
