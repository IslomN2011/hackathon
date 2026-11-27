import express from 'express';
import { z } from 'zod';
import { Message } from '../db/models/Message.js';
import { invalidateStorageCache } from '../db/storage.js';
import { storageGuard } from '../middleware/storageGuard.js';
import { isValidUzPhone, normalizePhone } from '../utils/ids.js';
import { AppError } from '../middleware/errors.js';

const router = express.Router();

const contactSchema = z.object({
  name: z.string().trim().min(2, "Ismingizni kiriting.").max(100),
  phone: z.string().trim().min(9, "Telefon raqamingizni kiriting.").max(30),
  text: z.string().trim().min(5, "Xabar matni kamida 5 ta belgidan iborat bo'lsin.").max(1000, "Xabar 1000 belgidan oshmasin."),
});

router.post('/', storageGuard('soft'), async (req, res, next) => {
  try {
    const parsed = contactSchema.parse(req.body);
    const phone = normalizePhone(parsed.phone);
    if (!isValidUzPhone(phone)) {
      throw new AppError(400, 'VALIDATION_ERROR', "Telefon raqami +998XXXXXXXXX formatida bo'lishi kerak.");
    }

    const message = await Message.create({
      name: parsed.name,
      phone,
      text: parsed.text,
    });

    // Jami 200 tadan oshsa eng eskilarini o'chiramiz
    const count = await Message.countDocuments();
    if (count > 200) {
      const oldest = await Message.find()
        .sort({ createdAt: 1 })
        .limit(count - 200)
        .select('_id')
        .lean();
      if (oldest.length > 0) {
        await Message.deleteMany({ _id: { $in: oldest.map((m) => m._id) } });
      }
    }

    invalidateStorageCache();
    res.status(201).json({ ok: true, data: { message } });
  } catch (err) {
    next(err);
  }
});

export default router;
