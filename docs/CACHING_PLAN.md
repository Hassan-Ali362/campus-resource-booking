# Caching plan

Browsing events is the most frequent read, so `GET /api/v1/resources` is cached in Redis. Implementation: `apps/api/src/services/event-cache.ts`.

| Aspect | Decision |
|---|---|
| Strategy | cache-aside: read Redis, else query PostgreSQL and store the result |
| Key | `campus:events:list:v{version}:page={page}:limit={limit}:q={query, lower case, URL-encoded}` |
| TTL | 60 seconds (`LIST_CACHE_TTL_SECONDS`) |
| Invalidation | `INCR campus:events:version` after every event write, reservation and cancellation |
| Not cached | `GET /resources/:id`, reservations and users |
| Visible in | the `x-cache` response header: `HIT`, `MISS` or `BYPASS` |

## Why a version number

One write can affect any page and any search. Raising the version makes all of them unreachable in one step, without scanning for keys; the TTL frees the memory. The version is read *before* the database, so a slow reader that raced with a write stores its old result under the old version, where nobody finds it.

## Consistency

Invalidation runs after the commit and before the response, so whoever made a reservation sees the new count on the next read. Seats are never sold from the cache: a reservation always checks PostgreSQL.

## When Redis is down

Commands fail fast (500 ms, no offline queue) and the request is served from PostgreSQL with `x-cache: BYPASS`. Health reports `degraded` with status 200, because the service still works. If only the invalidation fails, a page can stay old for at most one TTL.

Redis also carries the login limit and live updates. Without it sign-in still works, unlimited, and live updates reach only the users connected to the same copy of the API.

## Layers above

| Layer | Freshness |
|---|---|
| Next.js ISR page `/resources` | 60 seconds, or immediately after a write through the site |
| TanStack Query | 10 seconds, corrected by `seats:changed` |

Verified by `apps/api/test/events.test.ts` (MISS, HIT, then fresh after a booking) and `apps/api/test/health.test.ts` (Redis down).
