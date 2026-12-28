import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { DateBlock } from '@/components/event-bits';
import { EventBookingPanel } from '@/components/event-booking-panel';
import { ClockIcon, PinIcon } from '@/components/icons';
import { formatDate, formatTime } from '@/lib/format';
import { getEvent } from '@/lib/server-api';

/** SSR: rendered for every request and never cached, because seats decide whether a visitor can book. */
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

/** Shares one API call between the metadata and the page within a request. */
const loadEvent = cache(getEvent);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await loadEvent((await params).id);
  return { title: event?.title ?? 'Event not found' };
}

export default async function EventPage({ params }: Props) {
  const event = await loadEvent((await params).id);
  if (!event) notFound();

  return (
    <div className="container-page py-10">
      <Link href="/resources" className="text-sm font-semibold text-pine underline underline-offset-4">
        All events
      </Link>
      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
        <article>
          <div className="flex items-start gap-5">
            <DateBlock iso={event.startsAt} large />
            <div>
              <h1 className="text-3xl font-bold sm:text-4xl">{event.title}</h1>
              <p className="mt-1 text-muted">{event.category}</p>
            </div>
          </div>
          <dl className="mt-8 grid gap-4 border-y border-line py-5 sm:grid-cols-2">
            <div className="flex gap-3">
              <ClockIcon className="mt-0.5 size-5 text-pine" />
              <div>
                <dt className="text-sm text-muted">When</dt>
                <dd className="font-semibold">
                  {formatDate(event.startsAt)}, {formatTime(event.startsAt)}
                  <br />
                  until {formatDate(event.endsAt)}, {formatTime(event.endsAt)}
                </dd>
              </div>
            </div>
            <div className="flex gap-3">
              <PinIcon className="mt-0.5 size-5 text-pine" />
              <div>
                <dt className="text-sm text-muted">Where</dt>
                <dd className="font-semibold">{event.venue}</dd>
              </div>
            </div>
          </dl>
          <h2 className="mt-8 text-xl font-bold">About this event</h2>
          <p className="mt-2 max-w-prose leading-relaxed whitespace-pre-line">{event.description}</p>
        </article>
        <EventBookingPanel initial={event} />
      </div>
    </div>
  );
}
