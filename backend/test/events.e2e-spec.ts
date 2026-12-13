import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Events (e2e)', () => {
  let app: INestApplication<App>;

  const registerAndLogin = async (role: 'USER' | 'ADMIN' = 'USER'): Promise<string> => {
    const email = `user-${Date.now()}-${Math.random().toString(36).slice(2)}@test.io`;
    const password = 'correct horse battery';

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ name: 'Test User', email, password })
      .expect(201);

    if (role === 'ADMIN') {
      await app.get(PrismaService).user.update({ where: { email }, data: { role: 'ADMIN' } });
    }

    const { body } = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email, password })
      .expect(200);

    return body.accessToken;
  };

  // A valid event body; the code is unique per call because event codes must not repeat.
  const validEvent = () => ({
    code: `EVT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: 'Test Concert',
    venue: 'Test Arena',
    category: 'CONCERT',
    dateTime: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days ahead, so it is upcoming
    ticketPrice: 50,
    seatsAvailable: 100,
  });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects GET /api/events without a token with 401', async ()=> {
    await request(app.getHttpServer())
      .get('/api/events')
      .expect(401);
  });

  it('allows GET /api/events with a valid token', async ()=> {
    const token = await registerAndLogin();

    await request(app.getHttpServer())
      .get('/api/events')
      .set('Authorization',`Bearer ${token}`)
      .expect(200);
  });
  it('block user from POST /api/events with 403', async ()=>{
    const token = await registerAndLogin();

    await request(app.getHttpServer())
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(validEvent())
      .expect(403)
  });
  it('lets an admin create an event with 201', async () => {
  const token = await registerAndLogin('ADMIN');
  const event = validEvent();

  const { body } = await request(app.getHttpServer())
    .post('/api/events')
    .set('Authorization', `Bearer ${token}`)
    .send(event)
    .expect(201);

  expect(body).toMatchObject({
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    seatsAvailable: event.seatsAvailable,
  });
  expect(body.id).toEqual(expect.any(String));
});
  it('return 409 on duplicate event code',async ()=> {
    const token = await registerAndLogin('ADMIN')
    const event = validEvent();

    await request(app.getHttpServer())
    .post('/api/events')
    .set('Authorization', `Bearer ${token}`)
    .send(event)
    .expect(201);

    await request(app.getHttpServer())
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(event)
      .expect(409);
  });

  it.each([
    ['negative seats available', { seatsAvailable: -1 }],
    ['fractional seats available', { seatsAvailable: 1.5 }],
    ['negative ticket price', { ticketPrice: -10 }],
    ['unknown category', { category: 'PARTY' }],
    ['invalid date', { dateTime: 'not-a-date' }],
    ['empty name', { name: '' }],
  ])('returns 400 when creating an event with %s', async (_case, override) => {
    const token = await registerAndLogin('ADMIN');

    await request(app.getHttpServer())
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validEvent(), ...override })
      .expect(400);
  });

  it('GET /api/events returns only upcoming events', async () => {
    const token = await registerAndLogin('ADMIN');
    const future = validEvent();
    const past = { ...validEvent(), dateTime: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString() };

    for (const event of [future, past]) {
      await request(app.getHttpServer())
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(event)
        .expect(201);
    }

    const { body } = await request(app.getHttpServer())
      .get('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const codes = body.map((event: { code: string }) => event.code);
    expect(codes).toContain(future.code);
    expect(codes).not.toContain(past.code);
  });
});
