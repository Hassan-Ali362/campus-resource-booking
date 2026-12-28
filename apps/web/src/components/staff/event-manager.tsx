'use client';

import { useState } from 'react';
import type { EventDto } from '@campus/shared';
import { useDeleteEvent, useEvents } from '@/hooks/use-events';
import { formatDate, formatTime } from '@/lib/format';
import { ConfirmButton } from '../confirm-button';
import { Availability, DateBlock } from '../event-bits';
import { Pagination } from '../pagination';
import { EmptyState, ErrorNotice, SkeletonRows } from '../ui';
import { EventForm } from './event-form';

export function EventManager() {
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<EventDto | 'new' | null>(null);
  const { data, error, isPending, refetch } = useEvents({ page, limit: 10, q: '' });
  const remove = useDeleteEvent();

  return (
    <section aria-label="Events">
      {editing === null ? (
        <button type="button" className="btn btn-primary mb-6" onClick={() => setEditing('new')}>
          New event
        </button>
      ) : (
        <EventForm key={editing === 'new' ? 'new' : editing.id} event={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />
      )}
      {remove.error && (
        <div className="mb-4">
          <ErrorNotice title="Event not deleted" message={remove.error.message} />
        </div>
      )}
      {isPending && <SkeletonRows rows={4} label="Loading events" />}
      {error && !data && <ErrorNotice title="Events could not be loaded" message={error.message} onRetry={() => void refetch()} />}
      {data?.data.length === 0 && <EmptyState title="No events yet">Publish the first one with “New event”.</EmptyState>}
      <ul className="space-y-3">
        {data?.data.map((event) => (
          <li key={event.id} className="panel flex flex-wrap items-center gap-4 p-4">
            <DateBlock iso={event.startsAt} />
            <div className="min-w-0 flex-1 basis-52">
              <h3 className="font-bold">{event.title}</h3>
              <p className="text-sm text-muted">
                {formatDate(event.startsAt)}, {formatTime(event.startsAt)}, {event.venue}
              </p>
            </div>
            <div className="w-44">
              <Availability {...event} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="btn btn-secondary btn-small"
                aria-label={`Edit ${event.title}`}
                onClick={() => {
                  setEditing(event);
                  window.scrollTo({ top: 0 });
                }}
              >
                Edit
              </button>
              <ConfirmButton
                label="Delete"
                question="Delete for good?"
                confirmLabel="Yes, delete"
                pending={remove.isPending && remove.variables === event.id}
                onConfirm={() => remove.mutate(event.id)}
              />
            </div>
          </li>
        ))}
      </ul>
      {data && <Pagination meta={data.meta} onChange={setPage} />}
    </section>
  );
}
