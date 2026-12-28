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

export const connectRedis = (): Promise<void> => redis.connect().catch(() => undefined);
