'use client';

import { useState } from 'react';
import { MAX_SEATS_PER_RESERVATION, reservationInputSchema, type EventDto } from '@campus/shared';
import { useCreateReservation } from '@/hooks/use-reservations';
import { ApiError } from '@/lib/api-client';
import { formatDate, plural } from '@/lib/format';
import { ErrorNotice, Field, invalidProps } from './ui';

interface Props {
  events: EventDto[];
  /** On an event's own page the event is already chosen. */
  fixedEvent?: EventDto;
}
type Errors = Partial<Record<'resourceId' | 'seats', string>>;

const seatLabel = (event: EventDto) => (event.seatsAvailable === 0 ? 'no seats left' : `${plural(event.seatsAvailable, 'seat')} left`);

export function BookingForm({ events, fixedEvent }: Props) {
  const [resourceId, setResourceId] = useState(fixedEvent?.id ?? '');
  const [seats, setSeats] = useState('1');
  const [errors, setErrors] = useState<Errors>({});
  const create = useCreateReservation();

  function submit(formEvent: React.FormEvent) {
    formEvent.preventDefault();
    create.reset();
    const input = reservationInputSchema.safeParse({ resourceId, seats: seats === '' ? undefined : Number(seats) });
    const event = fixedEvent ?? events.find((e) => e.id === resourceId);
    if (!input.success || !event) {
      const issues = input.error?.issues ?? [];
      const messageFor = (field: keyof Errors) => issues.find((i) => i.path[0] === field)?.message;
      setErrors({ resourceId: messageFor('resourceId') ?? (event ? undefined : 'Choose an event'), seats: messageFor('seats') });
      return;
    }
    setErrors({});
    // Seats left are not pre-checked: the API decides, and its answer is shown below.
    create.mutate({ event, seats: input.data.seats }, { onSuccess: () => !fixedEvent && setResourceId('') });
  }

  return (
    <form noValidate onSubmit={submit} aria-label="Reserve seats" className="space-y-4">
      {!fixedEvent && (
        <Field label="Event" htmlFor="resourceId" error={errors.resourceId}>
          <select id="resourceId" className="control" value={resourceId} onChange={(e) => setResourceId(e.target.value)} {...invalidProps('resourceId', errors.resourceId)}>
            <option value="">Choose an event</option>
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.title}, {formatDate(event.startsAt)} ({seatLabel(event)})
              </option>
            ))}
          </select>
        </Field>
      )}
      <Field label="Seats" htmlFor="seats" error={errors.seats} hint={`Up to ${MAX_SEATS_PER_RESERVATION} per reservation`}>
        <input
          id="seats"
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_SEATS_PER_RESERVATION}
          className="control"
          value={seats}
          onChange={(e) => setSeats(e.target.value)}
          {...invalidProps('seats', errors.seats)}
        />
      </Field>
      {create.error && (
        <ErrorNotice
          title={create.error instanceof ApiError && create.error.status === 409 ? 'Reservation not possible' : 'Reservation not saved'}
          message={create.error.message}
        />
      )}
      {create.isSuccess && (
        <p role="status" className="rounded-lg bg-pine-tint px-4 py-3 text-sm font-medium text-pine-dark">
          Reserved. Staff will review it shortly.
        </p>
      )}
      <button type="submit" className="btn btn-primary w-full" disabled={create.isPending}>
        {create.isPending ? 'Reserving…' : 'Reserve seats'}
      </button>
    </form>
  );
}
