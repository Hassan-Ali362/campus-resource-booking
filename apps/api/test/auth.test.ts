import request from 'supertest';
import { prisma } from '../src/lib/db';
import { signSocketTicket } from '../src/lib/tokens';
import { app, makeUser, PASSWORD } from './helpers';

const login = (body: object) => request(app).post('/api/v1/auth/login').send(body);

describe('authentication', () => {
  it('returns an access token and the user with their role, never the hash', async () => {
    const { username } = await makeUser('STUDENT');
    const res = await login({ username, password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ username, role: 'STUDENT' });
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  it('gives the same 401 for a wrong password and an unknown user', async () => {
    const { username } = await makeUser('STUDENT');
    const wrong = await login({ username, password: 'nope' });
    const unknown = await login({ username: `${username}-x`, password: 'nope' });
    expect([wrong.status, unknown.status]).toEqual([401, 401]);
    expect(wrong.body.error.message).toBe(unknown.body.error.message);
  });

  it('answers 422 for missing fields and 400 for malformed JSON', async () => {
    expect((await login({})).status).toBe(422);
    const malformed = await request(app).post('/api/v1/auth/login').type('json').send('{"username":');
    expect(malformed.status).toBe(400);
  });

  it('rate limits repeated failures for one username without locking out others', async () => {
    const [target, other] = await Promise.all([makeUser('STUDENT'), makeUser('STUDENT')]);
    for (let i = 0; i < 10; i += 1) await login({ username: target.username, password: 'nope' });
    expect((await login({ username: target.username, password: PASSWORD })).status).toBe(429);
    expect((await login({ username: other.username, password: PASSWORD })).status).toBe(200);
  });

  it('rejects a socket ticket used as an access token', async () => {
    const { id } = await makeUser('STUDENT');
    const res = await request(app).get('/api/v1/bookings/mine').set('authorization', `Bearer ${signSocketTicket(id)}`);
    expect(res.status).toBe(401);
  });

  it('applies a role change to tokens that were already issued', async () => {
    const staff = await makeUser('STAFF');
    expect((await request(app).get('/api/v1/bookings').set(staff.auth)).status).toBe(200);
    await prisma.user.update({ where: { id: staff.id }, data: { role: 'STUDENT' } });
    expect((await request(app).get('/api/v1/bookings').set(staff.auth)).status).toBe(403);
  });
});
