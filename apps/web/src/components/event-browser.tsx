'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEvents } from '@/hooks/use-events';
import { plural } from '@/lib/format';
import type { CatalogueSnapshot } from '@/lib/server-api';
import { EventGrid } from './event-card';
import { SearchIcon } from './icons';
import { Pagination } from './pagination';
import { EmptyState, ErrorNotice } from './ui';

export function CatalogueSkeleton() {
  return (
    <div role="status" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <span className="sr-only">Loading events</span>
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="h-52 animate-pulse rounded-xl bg-line/70" />
      ))}
    </div>
  );
}

/** Search and paging live in the URL. The first page is seeded from the ISR snapshot. */
export function EventBrowser({ snapshot, pageSize }: { snapshot: CatalogueSnapshot | null; pageSize: number }) {
  const router = useRouter();
  const params = useSearchParams();
  const q = params.get('q')?.trim() ?? '';
  const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1);
  const isFirstPage = page === 1 && q === '';
  const { data, error, isPending, isPlaceholderData, refetch } = useEvents(
    { page, limit: pageSize, q },
    isFirstPage && snapshot ? snapshot : undefined,
  );

  const navigate = (next: { q: string; page: number }) => {
    const search = new URLSearchParams();
    if (next.q) search.set('q', next.q);
    if (next.page > 1) search.set('page', String(next.page));
    router.push(search.size ? `/resources?${search}` : '/resources');
  };

  return (
    <>
      <form
        key={q}
        role="search"
        className="mb-6 flex flex-col gap-2 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
          navigate({ q: String(new FormData(event.currentTarget).get('q')).trim(), page: 1 });
        }}
      >
        <label htmlFor="q" className="sr-only">
          Search events by title, category or venue
        </label>
        <input id="q" name="q" type="search" maxLength={100} defaultValue={q} placeholder="Title, category or venue" className="control sm:max-w-sm" />
        <button type="submit" className="btn btn-primary">
          <SearchIcon />
          Search
        </button>
        {q && (
          <button type="button" className="btn btn-secondary" onClick={() => navigate({ q: '', page: 1 })}>
            Clear search
          </button>
        )}
      </form>

      {isPending && <CatalogueSkeleton />}
      {error && !data && <ErrorNotice title="Events could not be loaded" message={error.message} onRetry={() => void refetch()} />}
      {data && (
        <div aria-busy={isPlaceholderData} className={isPlaceholderData ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
          <p role="status" className="mb-4 text-sm text-muted">
            {plural(data.meta.total, 'event')}
            {q && ` matching “${q}”`}
          </p>
          {data.data.length > 0 ? (
            <EventGrid events={data.data} />
          ) : (
            <EmptyState title={q ? 'No events match your search' : 'No events on this page'}>
              {q ? 'Try a shorter word, or clear the search to see everything.' : 'New events appear here as soon as staff publish them.'}
            </EmptyState>
          )}
          <Pagination meta={data.meta} onChange={(next) => navigate({ q, page: next })} />
        </div>
      )}
    </>
  );
}
