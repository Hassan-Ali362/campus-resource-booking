import { createServer } from 'node:http';
import { createApp } from './app';
import { prisma } from './lib/db';
import { logger } from './lib/logger';
import { connectRedis } from './lib/redis';
import { attachRealtime } from './realtime';

/** REST and WebSocket on one HTTP server. Listening is left to the caller. */
export function createHttpServer() {
  const server = createServer(createApp());
  const { close } = attachRealtime(server);
  void connectRedis();
  // Prisma connects lazily by default; doing it now keeps the first health check from timing out.
  prisma.$connect().catch((err: unknown) => logger.error({ err }, 'database unavailable at startup'));
  return { server, close };
}
