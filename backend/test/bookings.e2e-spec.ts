import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import * as helpers from './helpers.js';
import { daysAhead, validEvent } from './helpers.js';

describe('Bookings (e2e)', () => {
  let app: INestApplication<App>;

  const registerAndLogin = (role?: 'USER' | 'ADMIN') => helpers.registerAndLogin(app, role);
  const createEvent = async (overrides: object = {}) => {
    const [event] = await helpers.createEvents(app, await registerAndLogin('ADMIN'), [{ ...validEvent(), ...overrides }]);
    return event;
  };
  const seatsOf = async (eventId: string) =>
    (await app.get(PrismaService).event.findUniqueOrThrow({ where: { id: eventId } })).seatsAvailable;
  const book = (token: string, eventId: string, body: object) =>
    request(app.getHttpServer())
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send(body);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/events/:id/book', () => {
    it('rejects a request without a token with 401', async () => {
      const event = await createEvent();
      await request(app.getHttpServer()).post(`/api/events/${event.id}/book`).send({ tickets: 1 }).expect(401);
    });

    it('books tickets, stores the total price and takes the seats', async () => {
      const event = await createEvent({ ticketPrice: 50, seatsAvailable: 100 });

      const { body } = await book(await registerAndLogin(), event.id, { tickets: 2 }).expect(201);

      expect(body).toMatchObject({ eventId: event.id, tickets: 2, status: 'CONFIRMED' });
      expect(Number(body.totalPrice)).toBe(100);
      expect(body.userId).toEqual(expect.any(String));
      expect(body.bookedAt).toEqual(expect.any(String));
      expect(await seatsOf(event.id)).toBe(98);
    });

    it.each([
      ['zero tickets', { tickets: 0 }],
      ['negative tickets', { tickets: -1 }],
      ['fractional tickets', { tickets: 1.5 }],
      ['tickets as text', { tickets: '2' }],
      ['no tickets', {}],
    ])('rejects %s with 400 and leaves the seats alone', async (_case, body) => {
      const event = await createEvent({ seatsAvailable: 10 });

      await book(await registerAndLogin(), event.id, body).expect(400);

      expect(await seatsOf(event.id)).toBe(10);
    });

    it('rejects more tickets than seats available with 400 and leaves the seats alone', async () => {
      const event = await createEvent({ seatsAvailable: 3 });

      await book(await registerAndLogin(), event.id, { tickets: 4 }).expect(400);

      expect(await seatsOf(event.id)).toBe(3);
    });

    it('rejects booking an event that has already happened with 400', async () => {
      const event = await createEvent({ dateTime: daysAhead(-1) });

      await book(await registerAndLogin(), event.id, { tickets: 1 }).expect(400);

      expect(await seatsOf(event.id)).toBe(100);
    });

    it('returns 404 for an event that does not exist', async () => {
      await book(await registerAndLogin(), crypto.randomUUID(), { tickets: 1 }).expect(404);
    });

    it('never sells more seats than exist when people book at the same time', async () => {
      const event = await createEvent({ seatsAvailable: 5 });
      const token = await registerAndLogin();

      const responses = await Promise.all(Array.from({ length: 10 }, () => book(token, event.id, { tickets: 1 })));

      expect(responses.filter((r) => r.status === 201)).toHaveLength(5);
      expect(responses.filter((r) => r.status === 400)).toHaveLength(5);
      expect(await seatsOf(event.id)).toBe(0);
    });

    it('stops an admin deleting an event that has bookings with 409', async () => {
      const admin = await registerAndLogin('ADMIN');
      const [event] = await helpers.createEvents(app, admin, [validEvent()]);
      await book(await registerAndLogin(), event.id, { tickets: 1 }).expect(201);

      await request(app.getHttpServer())
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${admin}`)
        .expect(409);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    const addSeats = (token: string, eventId: string, body: object) =>
      request(app.getHttpServer())
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send(body);

    it('lets an admin add seats', async () => {
      const event = await createEvent({ seatsAvailable: 100 });

      const { body } = await addSeats(await registerAndLogin('ADMIN'), event.id, { seats: 50 }).expect(200);

      expect(body).toMatchObject({ id: event.id, seatsAvailable: 150 });
      expect(await seatsOf(event.id)).toBe(150);
    });

    it('blocks a regular user with 403', async () => {
      const event = await createEvent();
      await addSeats(await registerAndLogin(), event.id, { seats: 50 }).expect(403);
    });

    it.each([
      ['zero seats', { seats: 0 }],
      ['negative seats', { seats: -5 }],
      ['fractional seats', { seats: 2.5 }],
      ['no seats', {}],
    ])('rejects %s with 400', async (_case, body) => {
      const event = await createEvent({ seatsAvailable: 100 });

      await addSeats(await registerAndLogin('ADMIN'), event.id, body).expect(400);

      expect(await seatsOf(event.id)).toBe(100);
    });

    it('returns 404 for an event that does not exist', async () => {
      await addSeats(await registerAndLogin('ADMIN'), crypto.randomUUID(), { seats: 5 }).expect(404);
    });
  });

  describe('GET /api/bookings/me', () => {
    const myBookings = (token: string) =>
      request(app.getHttpServer()).get('/api/bookings/me').set('Authorization', `Bearer ${token}`);

    it('rejects a request without a token with 401', async () => {
      await request(app.getHttpServer()).get('/api/bookings/me').expect(401);
    });

    it("lists only the user's own bookings, newest first, with their events", async () => {
      const [first, second] = [await createEvent(), await createEvent()];
      const me = await registerAndLogin();
      const someoneElse = await registerAndLogin();
      const { body: older } = await book(me, first.id, { tickets: 1 }).expect(201);
      const { body: newer } = await book(me, second.id, { tickets: 2 }).expect(201);
      await book(someoneElse, first.id, { tickets: 1 }).expect(201);

      const { body } = await myBookings(me).expect(200);

      expect(body.map((b: { id: string }) => b.id)).toEqual([newer.id, older.id]);
      expect(body[0].event).toMatchObject({ id: second.id, name: second.name });
    });

    it('keeps the total price from booking time after the ticket price changes', async () => {
      const admin = await registerAndLogin('ADMIN');
      const [event] = await helpers.createEvents(app, admin, [{ ...validEvent(), ticketPrice: 50 }]);
      const me = await registerAndLogin();
      await book(me, event.id, { tickets: 2 }).expect(201);

      await request(app.getHttpServer())
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${admin}`)
        .send({ ...validEvent(), code: event.code, ticketPrice: 80 })
        .expect(200);

      const { body } = await myBookings(me).expect(200);
      expect(Number(body[0].totalPrice)).toBe(100);
    });
  });
});
