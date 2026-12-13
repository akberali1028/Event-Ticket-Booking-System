import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** Registers a user with a unique email, optionally promotes them to ADMIN, and returns their access token. */
export const registerAndLogin = async (app: INestApplication<App>, role: 'USER' | 'ADMIN' = 'USER'): Promise<string> => {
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

export const daysAhead = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

// A valid event body; the code is unique per call because event codes must not repeat.
export const validEvent = () => ({
  code: `EVT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  name: 'Test Concert',
  venue: 'Test Arena',
  category: 'CONCERT',
  dateTime: daysAhead(30), // upcoming
  ticketPrice: 50,
  seatsAvailable: 100,
});

/** Creates events as an admin and returns the created bodies. */
export const createEvents = async (app: INestApplication<App>, token: string, events: object[]) => {
  const created = [];
  for (const event of events) {
    const { body } = await request(app.getHttpServer())
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(event)
      .expect(201);
    created.push(body);
  }
  return created;
};
