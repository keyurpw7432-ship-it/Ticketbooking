import fs from 'fs';
import os from 'os';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import { Express } from 'express';
import { createDatabase } from '../../src/db/database';
import { createApp } from '../../src/app';

export interface TestContext {
  db: DatabaseSync;
  app: Express;
  dbPath: string;
  jwtSecret: string;
  cleanup: () => void;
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

  return {
    db,
    app,
    dbPath,
    jwtSecret,
    cleanup: () => {
      db.close();
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  };
}
