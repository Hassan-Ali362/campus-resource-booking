'use client';

import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { BookingForm } from '@/components/booking-form';
import { ReservationList } from '@/components/reservation-list';
import { EmptyState, ErrorNotice, SkeletonRows } from '@/components/ui';
import { useEvents } from '@/hooks/use-events';
import { useMyReservations } from '@/hooks/use-reservations';

const ALL_EVENTS = { page: 1, limit: 100, q: '' };

/** Client Component: personal, interactive and live, so nothing here could be cached or shared. */
export default function DashboardPage() {
  const { data: session } = useSession();
  const reservations = useMyReservations();
  const events = useEvents(ALL_EVENTS);
  const bookable = events.data?.data.filter((e) => e.status === 'OPEN' && new Date(e.startsAt) > new Date());

  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-bold">My reservations</h1>
      <p className="mt-1 min-h-6 text-muted">{session && `Signed in as ${session.user.name} (${session.user.username})`}</p>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
        <section aria-label="Reservation history" className="order-2 lg:order-1">
          {reservations.isPending && <SkeletonRows rows={3} label="Loading your reservations" />}
          {reservations.error && !reservations.data && (
            <ErrorNotice title="Your reservations could not be loaded" message={reservations.error.message} onRetry={() => void reservations.refetch()} />
          )}
          {reservations.data?.length === 0 && (
            <EmptyState title="You have no reservations yet">
              Pick an event in the form, or{' '}
              <Link href="/resources" className="font-semibold text-pine underline underline-offset-4">
                browse all events
              </Link>{' '}
              first.
            </EmptyState>
          )}
          {reservations.data && reservations.data.length > 0 && <ReservationList reservations={reservations.data} />}
        </section>

        <section aria-labelledby="reserve-heading" className="panel order-1 p-6 lg:order-2">
          <h2 id="reserve-heading" className="mb-4 text-xl font-bold">
            Reserve seats
          </h2>
          {events.isPending && <SkeletonRows rows={2} label="Loading events" />}
          {events.error && !events.data && (
            <ErrorNotice title="Events could not be loaded" message={events.error.message} onRetry={() => void events.refetch()} />
          )}
          {bookable && <BookingForm events={bookable} />}
        </section>
      </div>
    </div>
  );
}
