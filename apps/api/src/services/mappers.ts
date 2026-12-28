import type { Prisma } from '@prisma/client';
import type { EventDto, ManagedReservationDto, ReservationDto } from '@campus/shared';
import { userSelect } from '../middleware/auth';

export const reservationInclude = {
  event: { select: { id: true, title: true, venue: true, startsAt: true } },
  user: { select: userSelect },
} satisfies Prisma.ReservationInclude;

type EventRow = Prisma.EventGetPayload<object>;
type ReservationRow = Prisma.ReservationGetPayload<{ include: typeof reservationInclude }>;

export const toEventDto = (row: EventRow): EventDto => ({
  ...row,
  startsAt: row.startsAt.toISOString(),
  endsAt: row.endsAt.toISOString(),
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});

export const toReservationDto = (row: ReservationRow): ReservationDto => ({
  id: row.id,
  resourceId: row.eventId,
  seats: row.seats,
  status: row.status,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
  event: { ...row.event, startsAt: row.event.startsAt.toISOString() },
});

export const toManagedReservationDto = (row: ReservationRow): ManagedReservationDto => ({
  ...toReservationDto(row),
  student: { id: row.user.id, username: row.user.username, name: row.user.name },
});
