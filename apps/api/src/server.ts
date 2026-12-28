import { createServer } from 'node:http';
import { createApp } from './app';
import { config } from './config';
import { prisma } from './lib/db';
import { logger } from './lib/logger';
import { connectRedis, redis } from './lib/redis';
import { attachRealtime } from './realtime';

const server = createServer(createApp());
const io = attachRealtime(server);

void connectRedis();
// Prisma connects lazily by default; doing it now keeps the first health check from timing out.
prisma.$connect().catch((err: unknown) => logger.error({ err }, 'database unavailable at startup'));
server.listen(config.PORT, () => logger.info({ port: config.PORT }, 'api listening'));

let stopping = false;
async function shutdown(signal: string): Promise<void> {
  if (stopping) return;
  stopping = true;
  logger.info({ signal }, 'shutting down');
  setTimeout(() => process.exit(1), 10_000).unref();
  await io.close(); // also closes the HTTP server
  await prisma.$disconnect();
  redis.disconnect();
  process.exit(0);
}
process.on('SIGTERM', (signal) => void shutdown(signal));
process.on('SIGINT', (signal) => void shutdown(signal));
