import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/db.js';
import { Role } from '@prisma/client';
import { hashPassword } from '../src/utils/password.js';
import { signToken } from '../src/utils/jwt.js';
import { useDatabase } from './db-helper.js';

useDatabase();
const app = createApp();

async function seedUser(email: string, role: Role = Role.USER) {
  const user = await prisma.user.create({
    data: {
      email,
      name: email.split('@')[0],
      passwordHash: await hashPassword('secret12345'),
      role,
    },
  });
  const token = signToken({ sub: user.id, role: user.role });
  return { user, token };
}

describe('tickets', () => {
  let userToken: string;
  let userId: string;
  let adminToken: string;
  let adminId: string;

  beforeEach(async () => {
    const u = await seedUser('user@test.local');
    userToken = u.token;
    userId = u.user.id;
    const a = await seedUser('admin@test.local', Role.ADMIN);
    adminToken = a.token;
    adminId = a.user.id;
  });

  it('creates a ticket and lists it for its creator', async () => {
    const create = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'Login broken', description: '401 on submit', priority: 'HIGH' });
    expect(create.status).toBe(201);
    expect(create.body.title).toBe('Login broken');

    const list = await request(app)
      .get('/api/tickets')
      .set('Authorization', `Bearer ${userToken}`);
    expect(list.status).toBe(200);
    expect(list.body.items.length).toBe(1);
    expect(list.body.items[0].creator.id).toBe(userId);
  });

  it('prevents a non-admin user from changing priority or assignee', async () => {
    const create = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'T', description: 'd' });

    const patchPriority = await request(app)
      .patch(`/api/tickets/${create.body.id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ priority: 'URGENT' });
    expect(patchPriority.status).toBe(403);

    const patchAssignee = await request(app)
      .patch(`/api/tickets/${create.body.id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ assigneeId: adminId });
    expect(patchAssignee.status).toBe(403);
  });

  it('admin can assign, change priority, and change status; history is recorded', async () => {
    const create = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'T', description: 'd' });

    const patch = await request(app)
      .patch(`/api/tickets/${create.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ priority: 'URGENT', assigneeId: adminId, status: 'IN_PROGRESS' });
    expect(patch.status).toBe(200);

    const detail = await request(app)
      .get(`/api/tickets/${create.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(detail.body.history.length).toBe(3);
    const fields = detail.body.history.map((h: { field: string }) => h.field).sort();
    expect(fields).toEqual(['assigneeId', 'priority', 'status']);
  });

  it('sets resolvedAt when a ticket moves to RESOLVED', async () => {
    const create = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'T', description: 'd' });

    const patch = await request(app)
      .patch(`/api/tickets/${create.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'RESOLVED' });
    expect(patch.status).toBe(200);
    expect(patch.body.resolvedAt).toBeTruthy();
  });

  it('non-admin users cannot view tickets they did not create or get assigned', async () => {
    const other = await seedUser('other@test.local');

    const create = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${other.token}`)
      .send({ title: 'Private', description: 'secret' });

    const peek = await request(app)
      .get(`/api/tickets/${create.body.id}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(peek.status).toBe(403);
  });

  it('search finds tickets by text in title or description', async () => {
    await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'Printer on fire', description: 'the smoke is pink' });
    await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'Password reset', description: 'cannot access account' });

    const list = await request(app)
      .get('/api/tickets?q=printer')
      .set('Authorization', `Bearer ${userToken}`);
    expect(list.body.items.length).toBe(1);
    expect(list.body.items[0].title).toContain('Printer');
  });

  it('allows a comment from the creator and records it', async () => {
    const create = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'T', description: 'd' });

    const post = await request(app)
      .post(`/api/tickets/${create.body.id}/comments`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ body: 'any update?' });
    expect(post.status).toBe(201);

    const detail = await request(app)
      .get(`/api/tickets/${create.body.id}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(detail.body.comments.length).toBe(1);
    expect(detail.body.comments[0].body).toBe('any update?');
  });
});
