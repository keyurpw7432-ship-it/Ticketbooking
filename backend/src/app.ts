import cors from 'cors';
import express, { Express } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { errorHandler } from './middleware/errorHandler';
import { UserRepository } from './repositories/userRepository';
import { createAuthRouter } from './routes/authRoutes';
import { AuthService } from './services/authService';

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

  const userRepository = new UserRepository(options.db);
  const authService = new AuthService(userRepository, options.jwtSecret);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(authService));

  app.use(errorHandler);
  return app;
}
