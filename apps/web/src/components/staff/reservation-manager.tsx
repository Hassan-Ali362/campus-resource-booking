'use client';

import { useState } from 'react';
import { ALLOWED_TRANSITIONS, RESERVATION_STATUSES, type ManagedReservationDto, type ReservationStatus } from '@campus/shared';
import { useEvents } from '@/hooks/use-events';
import { useManagedReservations, useSetReservationStatus } from '@/hooks/use-reservations';
import { formatDate, titleCase } from '@/lib/format';
import type { ReservationFilters } from '@/lib/query-keys';
import { ConfirmButton } from '../confirm-button';
import { Pagination } from '../pagination';
import { EmptyState, ErrorNotice, Field, SkeletonRows, StatusBadge } from '../ui';

const ACTION_LABELS: Partial<Record<ReservationStatus, string>> = { CONFIRMED: 'Confirm', COMPLETED: 'Complete' };

function Actions({ reservation }: { reservation: ManagedReservationDto }) {
  const update = useSetReservationStatus();
  const next = ALLOWED_TRANSITIONS[reservation.status];
  if (next.length === 0) return <span className="text-sm text-muted">No further steps</span>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {next.map((status) =>
        status === 'CANCELLED' ? (
          <ConfirmButton
            key={status}
            label="Cancel"
            question="Release these seats?"
            confirmLabel="Yes, cancel"
            pending={update.isPending}
            onConfirm={() => update.mutate({ id: reservation.id, status })}
          />
        ) : (
          <button key={status} type="button" className="btn btn-primary btn-small" disabled={update.isPending} onClick={() => update.mutate({ id: reservation.id, status })}>
            {ACTION_LABELS[status]}
          </button>
        ),
      )}
      {update.error && (
        <p role="alert" className="w-full text-sm text-danger">
          {update.error.message}
        </p>
      )}
    </div>
  );
}

export function ReservationManager() {
  const [filters, setFilters] = useState<ReservationFilters>({ page: 1, resourceId: '', status: '' });
  const events = useEvents({ page: 1, limit: 100, q: '' });
  const { data, error, isPending, refetch } = useManagedReservations(filters);
  const filter = (change: Partial<ReservationFilters>) => setFilters((current) => ({ ...current, page: 1, ...change }));

  return (
    <section aria-label="Reservations">
      <div className="mb-6 grid gap-4 sm:grid-cols-[2fr_1fr]">
        <Field label="Event" htmlFor="filter-event">
          <select id="filter-event" className="control" value={filters.resourceId} onChange={(e) => filter({ resourceId: e.target.value })}>
            <option value="">All events</option>
            {events.data?.data.map((event) => (
              <option key={event.id} value={event.id}>
                {event.title}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Status" htmlFor="filter-status">
          <select id="filter-status" className="control" value={filters.status} onChange={(e) => filter({ status: e.target.value as ReservationFilters['status'] })}>
            <option value="">All statuses</option>
            {RESERVATION_STATUSES.map((status) => (
              <option key={status} value={status}>
                {titleCase(status)}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {isPending && <SkeletonRows rows={4} label="Loading reservations" />}
      {error && !data && <ErrorNotice title="Reservations could not be loaded" message={error.message} onRetry={() => void refetch()} />}
      {data?.data.length === 0 && <EmptyState title="No reservations here">New ones appear as students make them. Clear the filters to see the rest.</EmptyState>}
      {data && data.data.length > 0 && (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                {['Student', 'Event', 'Seats', 'Status', 'Next step'].map((heading) => (
                  <th key={heading} scope="col" className="px-4 py-3 font-semibold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.data.map((reservation) => (
                <tr key={reservation.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{reservation.student.name}</p>
                    <p className="text-muted">{reservation.student.username}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{reservation.event.title}</p>
                    <p className="text-muted">{formatDate(reservation.event.startsAt)}</p>
                  </td>
                  <td className="px-4 py-3">{reservation.seats}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={reservation.status} />
                  </td>
                  <td className="px-4 py-3">
                    <Actions reservation={reservation} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && <Pagination meta={data.meta} onChange={(page) => setFilters({ ...filters, page })} />}
    </section>
  );
}
