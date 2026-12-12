import { NextFunction, Request, Response } from 'express';
import { AuthService } from '../services/authService';
import { AuthPayload } from '../types';
import { ForbiddenError, UnauthorizedError } from './errorHandler';

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

/**
 * Builds JWT authentication and Admin authorization middlewares bound to AuthService.
 */
export function createAuthMiddleware(authService: AuthService) {
  function authenticate(req: Request, _res: Response, next: NextFunction): void {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next(new UnauthorizedError('Missing or malformed Authorization header'));
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      next(new UnauthorizedError('Authentication token is required'));
      return;
    }

    try {
      req.user = authService.verifyToken(token);
      next();
    } catch (error) {
      next(error);
    }
  }

  function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }
    if (req.user.role !== 'admin') {
      next(new ForbiddenError('Admin privileges are required for this action'));
      return;
    }
    next();
  }

  return { authenticate, requireAdmin };
}
