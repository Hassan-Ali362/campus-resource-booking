import type { EventDto, EventListQuery, Paginated } from '@campus/shared';
import { config } from '../config';
import { logger } from '../lib/logger';
import { redis } from '../lib/redis';

export type CacheOutcome = 'HIT' | 'MISS' | 'BYPASS';

const versionKey = `${config.CACHE_PREFIX}:events:version`;
const pageKey = (version: string, { page, limit, q }: EventListQuery) =>
  `${config.CACHE_PREFIX}:events:list:v${version}:page=${page}:limit=${limit}:q=${encodeURIComponent(q.toLowerCase())}`;

/**
 * Cache-aside with a versioned namespace. The version is read before the
 * database, so a slow reader that raced with a write stores its old rows under
 * the old version, where nobody looks again.
 */
export async function cachedEventPage(
  query: EventListQuery,
  load: () => Promise<Paginated<EventDto>>,
): Promise<{ result: Paginated<EventDto>; cache: CacheOutcome }> {
  let key: string;
  try {
    key = pageKey((await redis.get(versionKey)) ?? '0', query);
    const hit = await redis.get(key);
    if (hit) return { result: JSON.parse(hit) as Paginated<EventDto>, cache: 'HIT' };
  } catch {
    return { result: await load(), cache: 'BYPASS' };
  }

  const result = await load();
  await redis.set(key, JSON.stringify(result), 'EX', config.LIST_CACHE_TTL_SECONDS).catch(() => undefined);
  return { result, cache: 'MISS' };
}

/** O(1): every cached page and search becomes unreachable at once; the TTL reclaims the memory. */
export async function invalidateEventPages(): Promise<void> {
  try {
    await redis.incr(versionKey);
  } catch (err) {
    logger.warn({ reason: (err as Error).message }, 'event cache not invalidated; pages expire by TTL');
  }
}
