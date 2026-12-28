import { once } from 'node:events';
import Redis from 'ioredis';
import { config } from '../config';
import { logger } from './logger';

/**
 * Redis is an accelerator, not a dependency we may block on: commands fail
 * fast while it is down and callers fall back to PostgreSQL.
 */
export const redis = new Redis(config.REDIS_URL, {
  lazyConnect: true,
  enableOfflineQueue: false,
  maxRetriesPerRequest: 1,
  connectTimeout: 2_000,
  commandTimeout: config.REDIS_TIMEOUT_MS,
  retryStrategy: (attempt) => Math.min(attempt * 500, 10_000),
});

let lastState = '';
const report = (state: string, level: 'info' | 'warn', details: object = {}): void => {
  if (state === lastState) return; // one line per change, not one per retry
  lastState = state;
  logger[level](details, `redis ${state}`);
};
redis.on('ready', () => report('ready', 'info'));
redis.on('error', (err: Error) => report('unavailable, serving from the database', 'warn', { reason: err.message }));

/** For health checks. A process that has only just started gets a moment to finish connecting. */
export async function pingRedis(timeoutMs: number): Promise<void> {
  if (redis.status !== 'ready') await once(redis, 'ready', { signal: AbortSignal.timeout(timeoutMs) });
  await redis.ping();
}

/**
 * A connection for Socket.IO's publish/subscribe traffic. Unlike the cache it
 * waits for Redis, because the adapter does not handle rejected commands.
 */
export function createPubSubClient(): Redis {
  const client = new Redis(config.REDIS_URL, { maxRetriesPerRequest: null });
  client.on('error', () => undefined); // the cache connection already reports outages
  return client;
}

export const connectRedis = (): Promise<void> => redis.connect().catch(() => undefined);
