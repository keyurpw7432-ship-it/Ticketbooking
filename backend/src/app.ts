import cors from 'cors';
import express, { Express } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { createAuthMiddleware } from './middleware/authMiddleware';
import { errorHandler } from './middleware/errorHandler';
import { EventRepository } from './repositories/eventRepository';
import { UserRepository } from './repositories/userRepository';
import { createAuthRouter } from './routes/authRoutes';
import { createEventRouter } from './routes/eventRoutes';
import { AuthService } from './services/authService';
import { EventService } from './services/eventService';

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
  const eventRepository = new EventRepository(options.db);
  const authService = new AuthService(userRepository, options.jwtSecret);
  const eventService = new EventService(eventRepository);
  const { authenticate, requireAdmin } = createAuthMiddleware(authService);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(authService));
  app.use('/api/events', createEventRouter({ eventService, authenticate, requireAdmin }));

  app.use(errorHandler);
  return app;
}
