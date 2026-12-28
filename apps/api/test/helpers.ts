import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import type { Role } from '@campus/shared';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/db';
import { signAccessToken } from '../src/lib/tokens';

export const app = createApp();
export const PASSWORD = 'pass1234';

/** Each test creates its own rows, so files can run in parallel on one database. */
export async function makeUser(role: Role) {
  const username = `${role.toLowerCase()}-${randomUUID().slice(0, 8)}`;
  const user = await prisma.user.create({
    data: { username, name: username, role, passwordHash: await bcrypt.hash(PASSWORD, 4) },
  });
  return { id: user.id, username, auth: { authorization: `Bearer ${signAccessToken(user.id)}` } };
}

const DAY = 86_400_000;
export const eventInput = (overrides: object = {}) => ({
  title: `Event ${randomUUID().slice(0, 8)}`,
  description: 'An event created by the integration tests.',
  category: 'Workshop',
  venue: 'Test Hall',
  startsAt: new Date(Date.now() + DAY).toISOString(),
  endsAt: new Date(Date.now() + 2 * DAY).toISOString(),
  capacity: 10,
  ...overrides,
});

export const makeEvent = (overrides: { capacity?: number; startsAt?: string; status?: 'OPEN' | 'CLOSED' } = {}) => {
  const data = eventInput(overrides);
  return prisma.event.create({ data: { ...data, seatsAvailable: data.capacity } });
};

export const book = (auth: { authorization: string }, resourceId: string, seats = 1) =>
  request(app).post('/api/v1/bookings').set(auth).send({ resourceId, seats });

export const seatsLeft = async (id: string) => (await prisma.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;
