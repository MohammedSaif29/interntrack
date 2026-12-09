import fs from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { applicationRouter } from './routes/application.routes.js';
import { authRouter } from './routes/auth.routes.js';

const CLIENT_BUILD_DIR = path.resolve(import.meta.dirname, '../../client/dist');

/**
 * Builds the Express app without starting it or connecting to MongoDB,
 * so tests can drive it with supertest against their own database.
 */
export function createApp() {
  const app = express();

  // Behind a hosting proxy (Render, Railway...) this makes req.ip and secure cookies work.
  if (env.isProduction) app.set('trust proxy', 1);

  app.use(helmet()); // security headers, including a Content-Security-Policy
  if (env.CLIENT_ORIGIN) app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
  app.use(express.json({ limit: '50kb' }));
  app.use(cookieParser());
  if (env.NODE_ENV === 'development') app.use(morgan('dev'));

  app.get('/api/health', (_req, res) => {
    const database = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
    res.json({ status: 'ok', database });
  });
  app.use('/api/auth', authRouter);
  app.use('/api/applications', applicationRouter);
  app.use('/api', notFound);

  // In production one server hosts both the API and the built React app.
  if (env.isProduction && fs.existsSync(CLIENT_BUILD_DIR)) {
    app.use(express.static(CLIENT_BUILD_DIR));
    // Any other path is a client-side route: send index.html and let React Router handle it.
    app.get('/{*path}', (_req, res) => res.sendFile(path.join(CLIENT_BUILD_DIR, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
