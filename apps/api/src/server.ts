import { config } from './config';
import { createHttpServer } from './http-server';
import { prisma } from './lib/db';
import { logger } from './lib/logger';
import { redis } from './lib/redis';

/** Entry point for a normal long-running process: local development and tests. */
const { server, close } = createHttpServer();
server.listen(config.PORT, () => logger.info({ port: config.PORT }, 'api listening'));

let stopping = false;
async function shutdown(signal: string): Promise<void> {
  if (stopping) return;
  stopping = true;
  logger.info({ signal }, 'shutting down');
  setTimeout(() => process.exit(1), 10_000).unref();
  await close();
  await prisma.$disconnect();
  redis.disconnect();
  process.exit(0);
}
process.on('SIGTERM', (signal) => void shutdown(signal));
process.on('SIGINT', (signal) => void shutdown(signal));
