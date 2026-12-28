import { Router } from 'express';
import { prisma } from '../lib/db';
import { logger } from '../lib/logger';
import { pingRedis } from '../lib/redis';

/** Allows for a serverless database waking up. Must stay below the web app's 8-second limit. */
const PROBE_TIMEOUT_MS = 5_000;

async function probe(name: string, check: () => Promise<unknown>): Promise<'up' | 'down'> {
  let timer: NodeJS.Timeout | undefined;
  try {
    const timeout = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => reject(new Error('timed out')), PROBE_TIMEOUT_MS);
    });
    await Promise.race([check(), timeout]);
    return 'up';
  } catch (err) {
    logger.warn({ dependency: name, reason: (err as Error).message }, 'dependency check failed');
    return 'down';
  } finally {
    clearTimeout(timer);
  }
}

/** PostgreSQL is required (503). Redis has a fallback, so losing it only degrades the service. */
export const healthRoutes = Router().get('/', async (_req, res) => {
  const [database, cache] = await Promise.all([
    probe('database', () => prisma.$queryRaw`SELECT 1`),
    probe('redis', () => pingRedis(PROBE_TIMEOUT_MS)),
  ]);
  const status = database === 'down' ? 'unhealthy' : cache === 'down' ? 'degraded' : 'healthy';
  logger.info({ status, database, redis: cache }, 'health evaluated');
  res.status(database === 'up' ? 200 : 503).set('cache-control', 'no-store').json({
    status,
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    dependencies: { api: 'up', database, redis: cache },
  });
});
