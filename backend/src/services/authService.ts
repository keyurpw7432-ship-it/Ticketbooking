import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ConflictError, UnauthorizedError, ValidationError } from '../middleware/errorHandler';
import { UserRepository } from '../repositories/userRepository';
import { AuthPayload, SafeUser, User, UserRole } from '../types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_SALT_ROUNDS = 10;

export interface AuthResult {
  user: SafeUser;
  token: string;
}

/**
 * Handles user registration, credential verification, and JWT lifecycle.
 */
export class AuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly jwtSecret: string
  ) {}

  async register(input: { name?: unknown; email?: unknown; password?: unknown }): Promise<AuthResult> {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!name) {
      throw new ValidationError('Name is required');
    }
    if (!EMAIL_REGEX.test(email)) {
      throw new ValidationError('A valid email address is required');
    }
    if (password.length < 6) {
      throw new ValidationError('Password must be at least 6 characters long');
    }

    const existing = this.userRepository.findByEmail(email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
    // Public registration always creates a standard 'user' account.
    const user = this.userRepository.create({
      name,
      email,
      passwordHash,
      role: 'user'
    });

    return {
      user: this.toSafeUser(user),
      token: this.signToken(user)
    };
  }

  async login(input: { email?: unknown; password?: unknown }): Promise<AuthResult> {
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!email || !password) {
      throw new ValidationError('Email and password are required');
    }

    const user = this.userRepository.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid email or password');
    }

    return {
      user: this.toSafeUser(user),
      token: this.signToken(user)
    };
  }

  async ensureUserWithRole(params: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
  }): Promise<SafeUser> {
    const normalizedEmail = params.email.trim().toLowerCase();
    const existing = this.userRepository.findByEmail(normalizedEmail);
    if (existing) {
      return this.toSafeUser(existing);
    }
    const passwordHash = await bcrypt.hash(params.password, BCRYPT_SALT_ROUNDS);
    const created = this.userRepository.create({
      name: params.name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: params.role
    });
    return this.toSafeUser(created);
  }

  verifyToken(token: string): AuthPayload {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as AuthPayload;
      if (!decoded || typeof decoded.userId !== 'number' || !decoded.role) {
        throw new UnauthorizedError('Invalid authentication token');
      }
      return decoded;
    } catch {
      throw new UnauthorizedError('Invalid or expired authentication token');
    }
  }

  private signToken(user: User): string {
    const payload: AuthPayload = {
      userId: user.id,
      email: user.email,
      role: user.role
    };
    return jwt.sign(payload, this.jwtSecret, { expiresIn: '24h' });
  }

  private toSafeUser(user: User): SafeUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt
    };
  }
}
