import cors from 'cors';
import express, { Express } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { errorHandler } from './middleware/errorHandler';

export interface CreateAppOptions {
  db: DatabaseSync;
  jwtSecret: string;
  corsOrigin?: string;
}

/**
 * Constructs and configures the Express application with injected dependencies.
 */
export function createApp(options: CreateAppOptions): Express {
  const app = express();

  app.use(cors({ origin: options.corsOrigin ?? '*' }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use(errorHandler);
  return app;
}
