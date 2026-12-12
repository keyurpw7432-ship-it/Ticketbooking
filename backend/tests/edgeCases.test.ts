import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, TestContext } from './helpers/testContext';

describe('API Edge Cases & Health', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = createTestContext();
    adminToken = (await ctx.createUserAndToken({ email: 'admin@edge.com', role: 'admin' })).token;
    userToken = (await ctx.createUserAndToken({ email: 'user@edge.com', role: 'user' })).token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('returns health status on GET /api/health', async () => {
    const res = await request(ctx.app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('rejects malformed or tampered JWT tokens with 401', async () => {
    const res = await request(ctx.app)
      .get('/api/events')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(res.status).toBe(401);

    const emptyBearer = await request(ctx.app)
      .get('/api/bookings/me')
      .set('Authorization', 'Bearer ');
    expect(emptyBearer.status).toBe(401);
  });

  it('rejects invalid non-integer IDs and invalid search query filters with 400', async () => {
    const badEventId = await request(ctx.app)
      .post('/api/events/not-a-number/book')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(badEventId.status).toBe(400);

    const badBookingId = await request(ctx.app)
      .post('/api/bookings/0/cancel')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badBookingId.status).toBe(400);

    const badSearch = await request(ctx.app)
      .get('/api/events/search?minPrice=-5')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badSearch.status).toBe(400);

    const badDateSearch = await request(ctx.app)
      .get('/api/events/search?startDate=not-a-date')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badDateSearch.status).toBe(400);
  });

  it('allows only admins to view past events via ?includePast=true', async () => {
    const pastDate = new Date(Date.now() - 86400000).toISOString();
    await request(ctx.app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'PAST-99',
        name: 'Archived Concert',
        venue: 'Old Stage',
        category: 'concert',
        dateTime: pastDate,
        ticketPrice: 20,
        seatsAvailable: 10
      });

    const userRes = await request(ctx.app)
      .get('/api/events?includePast=true')
      .set('Authorization', `Bearer ${userToken}`);
    expect(userRes.status).toBe(200);
    expect(userRes.body.events).toHaveLength(0);

    const adminRes = await request(ctx.app)
      .get('/api/events?includePast=true')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.events).toHaveLength(1);
    expect(adminRes.body.events[0].eventCode).toBe('PAST-99');
  });
});
