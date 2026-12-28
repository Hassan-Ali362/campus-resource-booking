import 'server-only';
import type { EventDto, Paginated } from '@campus/shared';

/** Read on use, so a missing value fails the request with a clear message and not the whole build. */
export function apiUrl(path: string): string {
  const base = process.env.API_BASE_URL;
  if (!base) throw new Error('API_BASE_URL is not set');
  return `${base.replace(/\/$/, '')}${path}`;
}

export const CATALOGUE_REVALIDATE_SECONDS = 60;
export const CATALOGUE_PAGE_SIZE = 9;

export interface CatalogueSnapshot {
  events: Paginated<EventDto>;
  fetchedAt: number;
}

/**
 * First catalogue page for the ISR route. During `next build` an unreachable
 * API yields null, so a deployment never depends on API uptime. During later
 * regenerations it throws, which makes Next.js keep the last good page.
 */
export async function getCatalogueSnapshot(): Promise<CatalogueSnapshot | null> {
  try {
    const response = await fetch(apiUrl(`/api/v1/resources?page=1&limit=${CATALOGUE_PAGE_SIZE}`), {
      next: { revalidate: CATALOGUE_REVALIDATE_SECONDS },
    });
    if (!response.ok) throw new Error(`Catalogue request failed with ${response.status}`);
    return { events: (await response.json()) as Paginated<EventDto>, fetchedAt: Date.now() };
  } catch (err) {
    if (process.env.NEXT_PHASE === 'phase-production-build') return null;
    throw err;
  }
}

/** Always fresh. Returns null for an unknown ID. */
export async function getEvent(id: string): Promise<EventDto | null> {
  const response = await fetch(apiUrl(`/api/v1/resources/${encodeURIComponent(id)}`), { cache: 'no-store' });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Event request failed with ${response.status}`);
  return ((await response.json()) as { data: EventDto }).data;
}
