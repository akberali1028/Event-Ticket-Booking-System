import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

describe('Auth (e2e)',()=> {
  let app: INestApplication<App>;

    // shortcut: unique emails instead of cleaning the users table, add a DB reset once Prisma is wired into the app
    const uniqueEmail = () => `user-${Date.now()}-${Math.random().toString(36).slice(2)}@test.io`;

    beforeAll(async () => {
      const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
      app = moduleRef.createNestApplication();
      configureApp(app);
      await app.init();
    });

    afterAll(async () => {
      await app.close();
    });

  describe('Auth: POST /api/auth/register (e2e)', () => {
    
    it('registers a new user and returns it without the password', async () => {
      const email = uniqueEmail();

      const { body } = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ name: 'Test User', email, password: 'correct horse battery' })
        .expect(201);

      expect(body).toMatchObject({ email, name: 'Test User', role: 'USER' });
      expect(body.id).toEqual(expect.any(String));
      expect(body).not.toHaveProperty('password');
    });

    it('rejects an email that is already registered with 409', async()=>{
      const email = uniqueEmail();
      const user = { name: 'Test User', email, password:'correct horse battery'};

      await request(app.getHttpServer()).post('/api/auth/register').send(user).expect(201);
      await request(app.getHttpServer()).post('/api/auth/register').send(user).expect(409);
    });
    it('rejects a missing email with 400', async ()=> {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ name: 'Test User', password: 'correct horse battery' })
        .expect(400);
    });

    it('rejects an invalid email with 400', async ()=> {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ name: 'Test User',email: 'not-an-email', password: 'correct horse battery' })
        .expect(400);
    });

    it('rejects a password that is too short with 400', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ name: 'Test User',email: uniqueEmail(), password: 'correct' })
        .expect(400);

    });
    it('ignores a role sent in the body, so nobody can register as ADMIN', async () => {
      const { body } = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ name: 'Test User', email:uniqueEmail(), password: 'correct horse battery',role:"ADMIN" })
        .expect(201);

      expect(body.role).toBe('USER');
    });
  });

  describe('Auth POST /api/auth/login (e2e)', ()=>{
    it('logs in with correct credentials and returns 200 with an access token', async ()=>{
      const email =uniqueEmail();
      const password = 'correct horse battery';

      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ name: 'Test User', email, password })
        .expect(201);

      const { body } = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({email,password})
        .expect(200);

      expect(body.accessToken).toEqual(expect.any(String));

    });
    
    it('rejects a wrong password with 401',async ()=> {
      const email =uniqueEmail();

      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ name: 'Test User', email, password:'correct horse battery' })
        .expect(201);

      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({email,password:'wrong password'})
        .expect(401);

    });
    it('rejects an unknown email with 401',async () => {

      const email = uniqueEmail();

      await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({email, password : 'i am a so and so'})
      .expect(401);
      
    });
    it('rejects a missing email with 400', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ password: 'correct horse battery' })
        .expect(400);
    });

    it('rejects a missing password with 400', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: uniqueEmail() })
        .expect(400);
    });
  });
});
