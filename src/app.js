import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { config } from './config.js';
import { apiLimiter } from './middleware/limits.js';
import { errorHandler, notFoundHandler } from './middleware/errors.js';
import authRoutes from './routes/auth.js';
import carsRoutes from './routes/cars.js';
import contactRoutes from './routes/contact.js';
import meRoutes from './routes/me.js';
import loansRoutes from './routes/loans.js';
import transfersRoutes from './routes/transfers.js';
import adminRoutes from './routes/admin.js';
import filesRoutes from './routes/files.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../client/dist');
const indexHtmlPath = path.join(distDir, 'index.html');

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  const imgSrc = [
    "'self'",
    'data:',
    'blob:',
    'https://upload.wikimedia.org',
    'https://commons.wikimedia.org',
    'https://images.unsplash.com',
    ...config.extraImgHosts,
  ];

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc,
          fontSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          upgradeInsecureRequests: config.cookieSecure ? [] : null,
        },
      },
      crossOriginEmbedderPolicy: false,
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', apiLimiter);

  app.use('/api/auth', authRoutes);
  app.use('/api', carsRoutes);
  app.use('/api/contact', contactRoutes);
  app.use('/api/me', meRoutes);
  app.use('/api/loans', loansRoutes);
  app.use('/api/transfers', transfersRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/files', filesRoutes);

  app.use('/api', notFoundHandler);
  app.use('/files', notFoundHandler);

  if (fs.existsSync(indexHtmlPath)) {
    app.use(express.static(distDir, { maxAge: '1d' }));
    app.get('*', (_req, res) => {
      res.sendFile(indexHtmlPath);
    });
  } else {
    app.get('*', (_req, res) => {
      res
        .status(200)
        .type('html')
        .send(
          `<!doctype html><html lang="uz"><meta charset="utf-8"><title>Karvon</title><body style="font-family:system-ui;padding:40px;background:#F5F0E6;color:#10201C"><h1>Karvon</h1><p>Frontend hali yig'ilmagan. Avval <code>npm run build</code> ni bajaring.</p></body></html>`
        );
    });
  }

  app.use(errorHandler);
  return app;
}
