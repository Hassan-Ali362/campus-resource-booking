import type { Prisma } from '@prisma/client';
import {
  canTransition,
  sourcesOf,
  type ManagedReservationDto,
  type Paginated,
  type ReservationDto,
  type ReservationInput,
  type ReservationListQuery,
  type ReservationStatus,
} from '@campus/shared';
import { prisma } from '../lib/db';
import { conflict, forbidden, notFound } from '../lib/errors';
import { pageMeta } from '../lib/http';
import { logger } from '../lib/logger';
import { realtime } from '../realtime';
import { invalidateEventPages } from './event-cache';
import { reservationInclude, toEventDto, toManagedReservationDto, toReservationDto } from './mappers';

/**
 * The seat check and the decrement are one conditional UPDATE. PostgreSQL
 * serialises writers on the event row and re-evaluates the condition, so
 * simultaneous requests cannot both take the last seat.
 */
export async function createReservation(userId: string, { resourceId, seats }: ReservationInput): Promise<ReservationDto> {
  const { row, event } = await prisma.$transaction(async (tx) => {
    const [event] = await tx.event.updateManyAndReturn({
      where: { id: resourceId, status: 'OPEN', startsAt: { gt: new Date() }, seatsAvailable: { gte: seats } },
      data: { seatsAvailable: { decrement: seats } },
    });
    if (!event) throw await explainRefusal(tx, resourceId, seats);
    const row = await tx.reservation.create({ data: { eventId: resourceId, userId, seats }, include: reservationInclude });
    return { row, event: toEventDto(event) };
  });

  const reservation = toReservationDto(row);
  await invalidateEventPages();
  realtime.seatsChanged(event);
  realtime.reservationChanged(userId, { action: 'created', reservation });
  logger.info({ reservationId: row.id, eventId: resourceId, seats }, 'reservation created');
  return reservation;
}

async function explainRefusal(tx: Prisma.TransactionClient, eventId: string, seats: number) {
  const event = await tx.event.findUnique({ where: { id: eventId } });
  if (!event) return notFound('Event');
  if (event.status === 'CLOSED') return conflict('EVENT_CLOSED', `“${event.title}” is closed for reservations.`);
  if (event.startsAt <= new Date()) return conflict('EVENT_STARTED', `“${event.title}” has already started.`);
  return conflict(
    'NO_SEATS_LEFT',
    event.seatsAvailable === 0
      ? `No seats left for “${event.title}”.`
      : `No seats left for a group of ${seats}: only ${event.seatsAvailable} of ${event.capacity} remain for “${event.title}”.`,
  );
}

export async function listOwnReservations(userId: string): Promise<ReservationDto[]> {
  const rows = await prisma.reservation.findMany({
    where: { userId },
    include: reservationInclude,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });
  return rows.map(toReservationDto);
}

export async function listReservations(query: ReservationListQuery): Promise<Paginated<ManagedReservationDto>> {
  const { page, limit, status, resourceId } = query;
  const where: Prisma.ReservationWhereInput = { status, eventId: resourceId };
  const [rows, total] = await prisma.$transaction([
    prisma.reservation.findMany({
      where,
      include: reservationInclude,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.reservation.count({ where }),
  ]);
  return { data: rows.map(toManagedReservationDto), meta: pageMeta(page, limit, total) };
}

export async function cancelOwnReservation(id: string, userId: string): Promise<ReservationDto> {
  const owned = await prisma.reservation.findUnique({ where: { id }, select: { userId: true } });
  if (!owned) throw notFound('Reservation');
  if (owned.userId !== userId) throw forbidden('You can only cancel your own reservations');
  return toReservationDto(await changeStatus(id, 'CANCELLED'));
}

export const setReservationStatus = async (id: string, to: ReservationStatus): Promise<ManagedReservationDto> =>
  toManagedReservationDto(await changeStatus(id, to));

/** The current status is part of the UPDATE's condition, so a double cancel cannot return seats twice. */
async function changeStatus(id: string, to: ReservationStatus) {
  const { row, event } = await prisma.$transaction(async (tx) => {
    const { count } = await tx.reservation.updateMany({ where: { id, status: { in: sourcesOf(to) } }, data: { status: to } });
    const row = await tx.reservation.findUnique({ where: { id }, include: reservationInclude });
    if (!row) throw notFound('Reservation');
    if (count === 0) {
      throw conflict(
        'INVALID_TRANSITION',
        canTransition(row.status, to)
          ? 'This reservation was just changed by someone else. Refresh and try again.'
          : `A ${row.status.toLowerCase()} reservation cannot become ${to.toLowerCase()}.`,
      );
    }
    const event =
      to === 'CANCELLED'
        ? toEventDto(await tx.event.update({ where: { id: row.eventId }, data: { seatsAvailable: { increment: row.seats } } }))
        : null;
    return { row, event };
  });

  if (event) {
    await invalidateEventPages();
    realtime.seatsChanged(event);
  }
  realtime.reservationChanged(row.userId, { action: 'status-changed', reservation: toReservationDto(row) });
  logger.info({ reservationId: id, status: to }, 'reservation status changed');
  return row;
}
