import rateLimit from 'express-rate-limit';

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      ok: false,
      error: {
        code: 'TOO_MANY_REQUESTS',
        message: "Juda ko'p urinish. 15 daqiqadan keyin qayta urinib ko'ring.",
      },
    });
  },
});

export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      ok: false,
      error: {
        code: 'TOO_MANY_REQUESTS',
        message: "So'rovlar soni chegaradan oshdi. Biroz kuting.",
      },
    });
  },
});
