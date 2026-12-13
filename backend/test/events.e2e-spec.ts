import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import request from 'supertest';

describe('Events (e2e)', () => {
  let app: INestApplication<App>;

  // Registers a fresh user and logs in, returning the access token for protected routes.
  const registerAndLogin = async (): Promise<string> => {
    const email = `user-${Date.now()}-${Math.random().toString(36).slice(2)}@test.io`;
    const password = 'correct horse battery';

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ name: 'Test User', email, password })
      .expect(201);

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
});
