import express from 'express';
import cors from 'cors';
import { authRouter } from './routes/authRouter';
import { adminRouter } from './routes/adminRouter';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
      credentials: true,
    }),
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'querylens-backend' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/admin', adminRouter);

  return app;
}
