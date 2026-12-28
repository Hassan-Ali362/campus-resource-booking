import { prisma } from '../src/lib/db';
import { connectRedis, redis } from '../src/lib/redis';

jest.setTimeout(30_000); // real I/O on a possibly busy machine

// The same warm-up as server.ts.
beforeAll(() => Promise.all([connectRedis(), prisma.$connect()]));
afterAll(async () => {
  redis.disconnect();
  await prisma.$disconnect();
});
