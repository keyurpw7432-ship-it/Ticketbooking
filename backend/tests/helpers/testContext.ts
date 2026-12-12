import fs from 'fs';
import os from 'os';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import { Express } from 'express';
import request from 'supertest';
import { createDatabase } from '../../src/db/database';
import { createApp } from '../../src/app';
import { UserRepository } from '../../src/repositories/userRepository';
import { AuthService } from '../../src/services/authService';
import { SafeUser } from '../../src/types';

export interface TestContext {
  db: DatabaseSync;
  app: Express;
  dbPath: string;
  jwtSecret: string;
  cleanup: () => void;
  createUserAndToken: (params?: {
    name?: string;
    email?: string;
    password?: string;
    role?: 'user' | 'admin';
  }) => Promise<{ user: SafeUser; token: string }>;
}

/**
 * Creates an isolated temporary file-backed SQLite database and Express app for tests.
 */
export function createTestContext(): TestContext {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ticket-booking-test-'));
  const dbPath = path.join(tempDir, 'test.sqlite');
  const jwtSecret = 'test-jwt-secret-key';
  const db = createDatabase(dbPath);
  const app = createApp({ db, jwtSecret });
  const userRepo = new UserRepository(db);
  const authService = new AuthService(userRepo, jwtSecret);

  return {
    db,
    app,
    dbPath,
    jwtSecret,
    cleanup: () => {
      db.close();
      fs.rmSync(tempDir, { recursive: true, force: true });
    },
    createUserAndToken: async (params = {}) => {
      const suffix = Math.random().toString(36).slice(2, 8);
      const name = params.name ?? `User ${suffix}`;
      const email = params.email ?? `user-${suffix}@example.com`;
      const password = params.password ?? 'Password123!';
      const role = params.role ?? 'user';

      await authService.ensureUserWithRole({ name, email, password, role });
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email, password });

      return {
        user: loginRes.body.user,
        token: loginRes.body.token
      };
    }
  };
}
