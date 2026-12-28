import Link from 'next/link';
import type { EventDto } from '@campus/shared';
import { formatDate, formatTime } from '@/lib/format';
import { Availability, DateBlock } from './event-bits';
import { ClockIcon, PinIcon } from './icons';

export function EventCard({ event }: { event: EventDto }) {
  return (
    <article className="panel relative flex h-full flex-col p-5 transition-colors duration-150 focus-within:border-pine hover:border-pine">
      <div className="flex gap-4">
        <DateBlock iso={event.startsAt} />
        <div className="min-w-0">
          <h2 className="text-lg leading-snug font-bold">
            <Link href={`/resources/${event.id}`} className="after:absolute after:inset-0 after:rounded-xl">
              {event.title}
            </Link>
          </h2>
          <p className="mt-0.5 text-sm text-muted">{event.category}</p>
        </div>
      </div>
      <ul className="mt-4 mb-5 space-y-1.5 text-sm text-muted">
        <li className="flex items-center gap-2">
          <ClockIcon />
          {formatDate(event.startsAt)}, {formatTime(event.startsAt)}
        </li>
        <li className="flex items-center gap-2">
          <PinIcon />
          {event.venue}
        </li>
      </ul>
      <div className="mt-auto">
        <Availability {...event} />
      </div>
    </article>
  );
}

export function EventGrid({ events }: { events: EventDto[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => (
        <li key={event.id}>
          <EventCard event={event} />
        </li>
      ))}
    </ul>
  );
}
