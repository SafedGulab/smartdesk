import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { useDatabase } from './db-helper.js';

useDatabase();
const app = createApp();

describe('auth', () => {
  it('registers, logs in, and returns the user via /me', async () => {
    const register = await request(app).post('/api/auth/register').send({
      email: 'alice@test.local',
      name: 'Alice',
      password: 'secret12345',
    });
    expect(register.status).toBe(201);
    expect(register.body.token).toBeTruthy();
    expect(register.body.user.email).toBe('alice@test.local');

    const login = await request(app).post('/api/auth/login').send({
      email: 'alice@test.local',
      password: 'secret12345',
    });
    expect(login.status).toBe(200);
    const token = login.body.token;

    const me = await request(app).get('/api/users/me').set('Authorization', `Bearer ${token}`);
    expect(me.status).toBe(200);
    expect(me.body.email).toBe('alice@test.local');
    expect(me.body.role).toBe('USER');
  });

  it('rejects duplicate email registration', async () => {
    await request(app).post('/api/auth/register').send({
      email: 'dup@test.local',
      name: 'Dup',
      password: 'secret12345',
    });
    const second = await request(app).post('/api/auth/register').send({
      email: 'dup@test.local',
      name: 'Dup2',
      password: 'secret12345',
    });
    expect(second.status).toBe(409);
  });

  it('rejects bad credentials', async () => {
    await request(app).post('/api/auth/register').send({
      email: 'bob@test.local',
      name: 'Bob',
      password: 'secret12345',
    });
    const res = await request(app).post('/api/auth/login').send({
      email: 'bob@test.local',
      password: 'wrong-password',
    });
    expect(res.status).toBe(401);
  });

  it('rejects unauthenticated requests', async () => {
    const res = await request(app).get('/api/users/me');
    expect(res.status).toBe(401);
  });
});
