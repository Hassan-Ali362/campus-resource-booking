import type { ClientRateLimitInfo, Options, Store } from 'express-rate-limit';
import { config } from '../config';
import { redis } from './redis';

/** Counts attempts in Redis, so every copy of the API shares one limit. */
export class RedisRateLimitStore implements Store {
  private windowMs = 60_000;

  constructor(private readonly name: string) {}

  init(options: Options): void {
    this.windowMs = options.windowMs;
  }

  async increment(key: string): Promise<ClientRateLimitInfo> {
    const redisKey = this.keyFor(key);
    // One transaction: the counter can never exist without an expiry.
    const replies = await redis.multi().set(redisKey, 0, 'PX', this.windowMs, 'NX').incr(redisKey).pttl(redisKey).exec();
    const [hits, ttl] = [replies?.[1]?.[1], replies?.[2]?.[1]];
    if (typeof hits !== 'number' || typeof ttl !== 'number') throw new Error('Unexpected reply from Redis');
    return { totalHits: hits, resetTime: new Date(Date.now() + ttl) };
  }

  /** Runs after the response has been sent, so a failure has no one to report to. */
  async decrement(key: string): Promise<void> {
    await redis.decr(this.keyFor(key)).catch(() => undefined);
  }

  async resetKey(key: string): Promise<void> {
    await redis.del(this.keyFor(key));
  }

  private keyFor(key: string): string {
    return `${config.CACHE_PREFIX}:rate:${this.name}:${encodeURIComponent(key)}`;
  }
}
