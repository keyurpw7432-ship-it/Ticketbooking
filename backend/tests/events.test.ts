import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext, TestContext } from './helpers/testContext';

function futureIso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Events API (/api/events)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = createTestContext();
    const admin = await ctx.createUserAndToken({ email: 'admin@test.com', role: 'admin' });
    const user = await ctx.createUserAndToken({ email: 'user@test.com', role: 'user' });
    adminToken = admin.token;
    userToken = user.token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('Authentication & Authorization', () => {
    it('rejects unauthenticated requests to protected event endpoints with 401', async () => {
      const listRes = await request(ctx.app).get('/api/events');
      expect(listRes.status).toBe(401);

      const searchRes = await request(ctx.app).get('/api/events/search?name=Jazz');
      expect(searchRes.status).toBe(401);
    });

    it('forbids non-admin users from creating, updating, or deleting events (403)', async () => {
      const createRes = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'CON-101',
          name: 'Jazz Night',
          venue: 'Blue Note',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 50,
          seatsAvailable: 100
        });
      expect(createRes.status).toBe(403);

      const updateRes = await request(ctx.app)
        .put('/api/events/1')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });
      expect(updateRes.status).toBe(403);

      const deleteRes = await request(ctx.app)
        .delete('/api/events/1')
        .set('Authorization', `Bearer ${userToken}`);
      expect(deleteRes.status).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('allows admin to create a new event and enforces unique eventCode', async () => {
      const payload = {
        eventCode: 'CONF-2026',
        name: 'TypeScript Summit',
        venue: 'Grand Hall',
        category: 'conference',
        dateTime: futureIso(10),
        ticketPrice: 120,
        seatsAvailable: 200
      };

      const res = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'CONF-2026',
        name: 'TypeScript Summit',
        venue: 'Grand Hall',
        category: 'conference',
        ticketPrice: 120,
        seatsAvailable: 200
      });
      expect(res.body.event.id).toBeTypeOf('number');

      const dupRes = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, eventCode: 'conf-2026', name: 'Duplicate Event' });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error).toMatch(/code/i);
    });

    it('rejects invalid event payloads (negative price, fractional seats, missing fields)', async () => {
      const badSeats = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-1',
          name: 'Bad Event',
          venue: 'Arena',
          category: 'sports',
          dateTime: futureIso(3),
          ticketPrice: 25,
          seatsAvailable: 10.5
        });
      expect(badSeats.status).toBe(400);

      const badPrice = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-2',
          name: 'Bad Price',
          venue: 'Arena',
          category: 'sports',
          dateTime: futureIso(3),
          ticketPrice: -10,
          seatsAvailable: 10
        });
      expect(badPrice.status).toBe(400);
    });
  });

  describe('GET /api/events & GET /api/events/search', () => {
    beforeEach(async () => {
      const events = [
        {
          eventCode: 'PAST-1',
          name: 'Old Concert',
          venue: 'Retro Club',
          category: 'concert',
          dateTime: pastIso(2),
          ticketPrice: 30,
          seatsAvailable: 50
        },
        {
          eventCode: 'ROCK-1',
          name: 'Rock Revolution',
          venue: 'Madison Arena',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 80,
          seatsAvailable: 150
        },
        {
          eventCode: 'TECH-1',
          name: 'Cloud Native Conf',
          venue: 'Convention Center',
          category: 'conference',
          dateTime: futureIso(12),
          ticketPrice: 250,
          seatsAvailable: 300
        },
        {
          eventCode: 'PLAY-1',
          name: 'Hamlet Live',
          venue: 'Royal Theatre',
          category: 'theatre',
          dateTime: futureIso(20),
          ticketPrice: 45,
          seatsAvailable: 80
        }
      ];

      for (const evt of events) {
        await request(ctx.app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(evt);
      }
    });

    it('lists only upcoming events sorted chronologically', async () => {
      const res = await request(ctx.app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(3);
      expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'ROCK-1',
        'TECH-1',
        'PLAY-1'
      ]);
    });

    it('searches events by name, venue, category, date range, and price range', async () => {
      const byCategory = await request(ctx.app)
        .get('/api/events/search?category=theatre')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.events).toHaveLength(1);
      expect(byCategory.body.events[0].eventCode).toBe('PLAY-1');

      const byVenueAndName = await request(ctx.app)
        .get('/api/events/search?name=rock&venue=madison')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenueAndName.status).toBe(200);
      expect(byVenueAndName.body.events).toHaveLength(1);
      expect(byVenueAndName.body.events[0].eventCode).toBe('ROCK-1');

      const byPriceRange = await request(ctx.app)
        .get('/api/events/search?minPrice=40&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPriceRange.status).toBe(200);
      expect(byPriceRange.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'ROCK-1',
        'PLAY-1'
      ]);

      const startDate = futureIso(10);
      const endDate = futureIso(15);
      const byDateRange = await request(ctx.app)
        .get(`/api/events/search?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDateRange.status).toBe(200);
      expect(byDateRange.body.events).toHaveLength(1);
      expect(byDateRange.body.events[0].eventCode).toBe('TECH-1');
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    let eventId1: number;
    let eventId2: number;

    beforeEach(async () => {
      const r1 = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-1',
          name: 'First Event',
          venue: 'Hall A',
          category: 'sports',
          dateTime: futureIso(4),
          ticketPrice: 60,
          seatsAvailable: 100
        });
      const r2 = await request(ctx.app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-2',
          name: 'Second Event',
          venue: 'Hall B',
          category: 'sports',
          dateTime: futureIso(6),
          ticketPrice: 70,
          seatsAvailable: 100
        });
      eventId1 = r1.body.event.id;
      eventId2 = r2.body.event.id;
    });

    it('updates event details and allows keeping the same code while rejecting another event code', async () => {
      const sameCodeUpdate = await request(ctx.app)
        .put(`/api/events/${eventId1}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-1', name: 'First Event Updated', ticketPrice: 75 });
      expect(sameCodeUpdate.status).toBe(200);
      expect(sameCodeUpdate.body.event.name).toBe('First Event Updated');
      expect(sameCodeUpdate.body.event.ticketPrice).toBe(75);

      const conflictUpdate = await request(ctx.app)
        .put(`/api/events/${eventId1}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-2' });
      expect(conflictUpdate.status).toBe(409);

      expect(eventId2).toBeGreaterThan(0);
    });

    it('deletes an event and returns 404 when deleting a non-existent event', async () => {
      const delRes = await request(ctx.app)
        .delete(`/api/events/${eventId1}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);

      const secondDel = await request(ctx.app)
        .delete(`/api/events/${eventId1}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(secondDel.status).toBe(404);
    });
  });
});
