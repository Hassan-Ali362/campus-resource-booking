'use client';

import { canTransition, type ReservationDto } from '@campus/shared';
import { isOptimistic, useCancelReservation } from '@/hooks/use-reservations';
import { formatDate, formatTime, plural } from '@/lib/format';
import { ConfirmButton } from './confirm-button';
import { DateBlock } from './event-bits';
import { ErrorNotice, StatusBadge } from './ui';

export function ReservationList({ reservations }: { reservations: ReservationDto[] }) {
  const cancel = useCancelReservation();
  return (
    <>
      {cancel.error && (
        <div className="mb-4">
          <ErrorNotice title="Reservation not cancelled" message={cancel.error.message} />
        </div>
      )}
      <ul aria-label="Your reservations" className="space-y-3">
        {reservations.map((reservation) => {
          const saving = isOptimistic(reservation);
          return (
            <li key={reservation.id} data-optimistic={saving || undefined} className={`panel flex flex-wrap items-center gap-4 p-4 ${saving ? 'opacity-70' : ''}`}>
              <DateBlock iso={reservation.event.startsAt} />
              <div className="min-w-0 flex-1 basis-52">
                <h3 className="font-bold">{reservation.event.title}</h3>
                <p className="text-sm text-muted">
                  {formatDate(reservation.event.startsAt)}, {formatTime(reservation.event.startsAt)}, {reservation.event.venue}
                </p>
                <p className="text-sm text-muted">{plural(reservation.seats, 'seat')}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status={reservation.status} />
                {saving && <span className="text-sm text-muted">Saving…</span>}
                {!saving && canTransition(reservation.status, 'CANCELLED') && (
                  <ConfirmButton
                    label="Cancel"
                    question="Give up these seats?"
                    confirmLabel="Yes, cancel"
                    pending={cancel.isPending && cancel.variables === reservation.id}
                    onConfirm={() => cancel.mutate(reservation.id)}
                  />
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
