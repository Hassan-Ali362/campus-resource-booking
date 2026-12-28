import request from 'supertest';
import { prisma } from '../src/lib/db';
import { redis } from '../src/lib/redis';
import { app } from './helpers';

describe('health and correlation', () => {
  afterEach(() => jest.restoreAllMocks());

  it('reports real dependency state', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'healthy', dependencies: { api: 'up', database: 'up', redis: 'up' } });
    expect(res.body.uptime).toEqual(expect.any(Number));
    expect(new Date(res.body.timestamp).toISOString()).toBe(res.body.timestamp);
  });

  it('answers 503 when the database is down', async () => {
    jest.spyOn(prisma, '$queryRaw').mockRejectedValue(new Error('connection refused'));
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(503);
    expect(res.body).toMatchObject({ status: 'unhealthy', dependencies: { database: 'down' } });
  });

  it('degrades, but keeps listing events, when Redis is down', async () => {
    redis.disconnect();
    try {
      const health = await request(app).get('/api/health');
      expect(health.status).toBe(200);
      expect(health.body).toMatchObject({ status: 'degraded', dependencies: { redis: 'down' } });
      const list = await request(app).get('/api/v1/resources');
      expect(list.status).toBe(200);
      expect(list.headers['x-cache']).toBe('BYPASS');
    } finally {
      await redis.connect();
    }
  });

  it('echoes a supplied correlation ID, replaces an unsafe one and reports it in errors', async () => {
    const id = 'exam-FA23-BCS-115';
    const kept = await request(app).get('/api/v1/resources/missing').set('x-correlation-id', id);
    expect(kept.headers['x-correlation-id']).toBe(id);
    expect(kept.body.error.correlationId).toBe(id);
    const replaced = await request(app).get('/api/health').set('x-correlation-id', 'bad id "}');
    expect(replaced.headers['x-correlation-id']).toMatch(/^[0-9a-f-]{36}$/);
  });
});
