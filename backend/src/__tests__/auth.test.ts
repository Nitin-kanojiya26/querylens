import request from 'supertest';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { createApp } from '../app';
import { getJwtSecret } from '../middleware/auth';

describe('Auth & Role Middleware', () => {
  const app = createApp();
  const secret = getJwtSecret();

  it('returns 401 on /api/admin/ping without token', async () => {
    const res = await request(app).get('/api/admin/ping');
    expect(res.status).toBe(401);
  });

  it('returns 401 on /api/admin/ping with invalid token', async () => {
    const res = await request(app)
      .get('/api/admin/ping')
      .set('Authorization', 'Bearer invalid-token');
    expect(res.status).toBe(401);
  });

  it('returns 403 on /api/admin/ping for non-admin user', async () => {
    const userToken = jwt.sign({ userId: 'u1', email: 'user@test.local', role: Role.USER }, secret);
    const res = await request(app)
      .get('/api/admin/ping')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(403);
  });

  it('returns 200 on /api/admin/ping for admin user', async () => {
    const adminToken = jwt.sign(
      { userId: 'a1', email: 'admin@test.local', role: Role.ADMIN },
      secret,
    );
    const res = await request(app)
      .get('/api/admin/ping')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
});
