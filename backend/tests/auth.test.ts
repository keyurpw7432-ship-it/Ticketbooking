import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, TestContext } from './helpers/testContext';

describe('Auth API (/api/auth)', () => {
  let ctx: TestContext;

  beforeEach(() => {
    ctx = createTestContext();
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user with hashed password and returns a JWT token', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Johnson',
          email: 'Alice@Example.com',
          password: 'Password123!'
        });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'user'
      });
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.user.password).toBeUndefined();
    });

    it('never allows self-registration as admin even if role is sent in body', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({
          name: 'Mallory',
          email: 'mallory@example.com',
          password: 'Password123!',
          role: 'admin'
        });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });

    it('rejects duplicate email registration with 409 Conflict', async () => {
      await request(ctx.app)
        .post('/api/auth/register')
        .send({
          name: 'Bob',
          email: 'bob@example.com',
          password: 'Password123!'
        });

      const dupRes = await request(ctx.app)
        .post('/api/auth/register')
        .send({
          name: 'Bob Two',
          email: 'BOB@example.com',
          password: 'Password123!'
        });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error).toMatch(/email/i);
    });

    it('rejects missing fields, invalid email, or short password with 400', async () => {
      const badEmail = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Test', email: 'not-an-email', password: 'Password123!' });
      expect(badEmail.status).toBe(400);

      const shortPassword = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: 'Test', email: 'test@example.com', password: '123' });
      expect(shortPassword.status).toBe(400);

      const missingName = await request(ctx.app)
        .post('/api/auth/register')
        .send({ name: '   ', email: 'test@example.com', password: 'Password123!' });
      expect(missingName.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(ctx.app)
        .post('/api/auth/register')
        .send({
          name: 'Jane Doe',
          email: 'jane@example.com',
          password: 'SecretPassword1!'
        });
    });

    it('logs in an existing user and returns user + JWT token', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({
          email: 'JANE@example.com',
          password: 'SecretPassword1!'
        });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Jane Doe',
        email: 'jane@example.com',
        role: 'user'
      });
    });

    it('rejects invalid password or unknown email with 401', async () => {
      const wrongPass = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: 'jane@example.com', password: 'WrongPassword!' });
      expect(wrongPass.status).toBe(401);

      const unknownUser = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: 'SecretPassword1!' });
      expect(unknownUser.status).toBe(401);
    });

    it('rejects missing email or password with 400', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: '', password: '' });
      expect(res.status).toBe(400);
    });
  });
});
