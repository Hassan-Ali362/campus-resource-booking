import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CatalogueSkeleton, EventBrowser } from '@/components/event-browser';
import { EventGrid } from '@/components/event-card';
import { CATALOGUE_PAGE_SIZE, getCatalogueSnapshot } from '@/lib/server-api';

/**
 * ISR: regenerated at most once a minute, and at once after any write made
 * through this site (see revalidatePath in lib/proxy.ts).
 */
export const revalidate = 60;

export const metadata: Metadata = { title: 'Events' };

export default async function EventsPage() {
  const snapshot = await getCatalogueSnapshot();
  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-bold">Events</h1>
      <p className="mt-1 mb-6 text-muted">Seat counts update while you watch.</p>
      {/* The search box needs the URL, which a static page does not have. The
          fallback is therefore what goes into the regenerated HTML. */}
      <Suspense fallback={snapshot ? <EventGrid events={snapshot.events.data} /> : <CatalogueSkeleton />}>
        <EventBrowser snapshot={snapshot} pageSize={CATALOGUE_PAGE_SIZE} />
      </Suspense>
    </div>
  );
}
