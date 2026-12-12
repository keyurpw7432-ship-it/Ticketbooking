import { DatabaseSync } from 'node:sqlite';
import { User, UserRole } from '../types';

interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

/**
 * Encapsulates SQLite persistence operations for user accounts.
 */
export class UserRepository {
  constructor(private readonly db: DatabaseSync) {}

  findByEmail(email: string): User | null {
    const stmt = this.db.prepare(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?'
    );
    const row = stmt.get(email) as UserRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  findById(id: number): User | null {
    const stmt = this.db.prepare(
      'SELECT id, name, email, password_hash, role, created_at FROM users WHERE id = ?'
    );
    const row = stmt.get(id) as UserRow | undefined;
    return row ? this.mapRow(row) : null;
  }

  create(params: { name: string; email: string; passwordHash: string; role: UserRole }): User {
    const createdAt = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO users (name, email, password_hash, role, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);
    const result = stmt.run(params.name, params.email, params.passwordHash, params.role, createdAt);
    const id = Number(result.lastInsertRowid);
    return {
      id,
      name: params.name,
      email: params.email,
      passwordHash: params.passwordHash,
      role: params.role,
      createdAt
    };
  }

  private mapRow(row: UserRow): User {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      passwordHash: row.password_hash,
      role: row.role,
      createdAt: row.created_at
    };
  }
}
