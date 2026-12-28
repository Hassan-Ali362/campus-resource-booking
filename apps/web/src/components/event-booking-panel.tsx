'use client';

import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { isManager, type EventDto } from '@campus/shared';
import { useEvent } from '@/hooks/use-events';
import { BookingForm } from './booking-form';
import { Availability } from './event-bits';

/** Live seat count, plus the action that fits who is looking. */
export function EventBookingPanel({ initial }: { initial: EventDto }) {
  const event = useEvent(initial);
  const { data: session, status } = useSession();
  const role = session?.user.role;
  const started = new Date(event.startsAt) <= new Date();

  return (
    <section aria-label="Reservation" className="panel p-6">
      <div aria-live="polite">
        <Availability {...event} />
      </div>
      <div className="mt-6">
        {started ? (
          <p className="text-sm text-muted">This event has already started, so it no longer takes reservations.</p>
        ) : event.status === 'CLOSED' ? (
          <p className="text-sm text-muted">Staff have closed reservations for this event.</p>
        ) : role === 'STUDENT' ? (
          <>
            <BookingForm events={[event]} fixedEvent={event} />
            <p className="mt-4 text-sm">
              <Link href="/dashboard" className="font-semibold text-pine underline underline-offset-4">
                See my reservations
              </Link>
            </p>
          </>
        ) : isManager(role) ? (
          <Link href="/staff" className="btn btn-secondary w-full">
            Manage in the console
          </Link>
        ) : status === 'unauthenticated' ? (
          <Link href={`/login?callbackUrl=/resources/${event.id}`} className="btn btn-primary w-full">
            Sign in to reserve seats
          </Link>
        ) : (
          <div className="h-11 animate-pulse rounded-lg bg-line/70" />
        )}
      </div>
    </section>
  );
}
