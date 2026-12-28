import type { EventDto } from '@campus/shared';
import { formatDay, formatMonth, plural } from '@/lib/format';

export function DateBlock({ iso, large = false }: { iso: string; large?: boolean }) {
  return (
    <div className={`grid shrink-0 place-content-center rounded-lg bg-marigold text-center leading-none text-ink ${large ? 'size-20' : 'size-14'}`}>
      <span className={`font-bold ${large ? 'text-3xl' : 'text-xl'}`}>{formatDay(iso)}</span>
      <span className="mt-1 text-xs font-semibold">{formatMonth(iso)}</span>
    </div>
  );
}

type Seats = Pick<EventDto, 'capacity' | 'seatsAvailable' | 'status'>;

/** Availability in words first; the bar repeats it for scanning. */
export function Availability({ capacity, seatsAvailable, status }: Seats) {
  const soldOut = seatsAvailable === 0;
  const scarce = !soldOut && seatsAvailable <= Math.max(3, capacity * 0.15);
  const text =
    status === 'CLOSED' ? 'Reservations closed' : soldOut ? 'No seats left' : `${seatsAvailable} of ${plural(capacity, 'seat')} left`;
  const muted = status === 'CLOSED' || soldOut;
  return (
    <div>
      <p className={`text-sm font-semibold ${muted ? 'text-danger' : scarce ? 'text-amber-ink' : 'text-pine'}`}>{text}</p>
      <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${muted ? 'bg-muted' : scarce ? 'bg-marigold' : 'bg-pine'}`}
          style={{ width: `${(seatsAvailable / capacity) * 100}%` }}
        />
      </div>
    </div>
  );
}
