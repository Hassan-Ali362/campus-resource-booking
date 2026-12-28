import type { Event, Prisma } from '@prisma/client';
import type { EventDto, EventInput, EventListQuery, EventPatch, Paginated } from '@campus/shared';
import { prisma } from '../lib/db';
import { AppError, conflict, notFound } from '../lib/errors';
import { pageMeta } from '../lib/http';
import { logger } from '../lib/logger';
import { realtime } from '../realtime';
import { cachedEventPage, invalidateEventPages } from './event-cache';
import { toEventDto } from './mappers';

export function listEvents(query: EventListQuery) {
  return cachedEventPage(query, async (): Promise<Paginated<EventDto>> => {
    const { page, limit, q } = query;
    const contains = { contains: q, mode: 'insensitive' as const };
    const where: Prisma.EventWhereInput = q ? { OR: [{ title: contains }, { category: contains }, { venue: contains }] } : {};
    const [rows, total] = await prisma.$transaction([
      prisma.event.findMany({ where, orderBy: [{ startsAt: 'asc' }, { id: 'asc' }], skip: (page - 1) * limit, take: limit }),
      prisma.event.count({ where }),
    ]);
    return { data: rows.map(toEventDto), meta: pageMeta(page, limit, total) };
  });
}

export async function getEvent(id: string): Promise<EventDto> {
  const row = await prisma.event.findUnique({ where: { id } });
  if (!row) throw notFound('Event');
  return toEventDto(row);
}

export async function createEvent(input: EventInput): Promise<EventDto> {
  const event = toEventDto(await prisma.event.create({ data: { ...input, seatsAvailable: input.capacity } }));
  await invalidateEventPages();
  realtime.eventChanged(event.id, 'created');
  logger.info({ eventId: event.id }, 'event created');
  return event;
}

/** Row lock: seat counts cannot move while capacity or deletion is being decided. */
async function lockEvent(tx: Prisma.TransactionClient, id: string): Promise<Event> {
  await tx.$queryRaw`SELECT 1 FROM "Event" WHERE "id" = ${id} FOR UPDATE`;
  const event = await tx.event.findUnique({ where: { id } });
  if (!event) throw notFound('Event');
  return event;
}

/** Serves both PUT (full input) and PATCH (subset). */
export async function updateEvent(id: string, changes: EventPatch): Promise<EventDto> {
  const event = await prisma.$transaction(async (tx) => {
    const current = await lockEvent(tx, id);

    const startsAt = changes.startsAt ? new Date(changes.startsAt) : current.startsAt;
    const endsAt = changes.endsAt ? new Date(changes.endsAt) : current.endsAt;
    if (endsAt <= startsAt) {
      const message = 'The end must be after the start';
      throw new AppError(422, 'VALIDATION_FAILED', message, [{ field: 'endsAt', message }]);
    }

    const reserved = current.capacity - current.seatsAvailable;
    const capacity = changes.capacity ?? current.capacity;
    if (capacity < reserved) {
      throw conflict('CAPACITY_BELOW_RESERVED', `${reserved} seats are already reserved, so capacity cannot be ${capacity}.`);
    }
    return toEventDto(
      await tx.event.update({ where: { id }, data: { ...changes, startsAt, endsAt, seatsAvailable: capacity - reserved } }),
    );
  });
  await invalidateEventPages();
  realtime.eventChanged(id, 'updated');
  realtime.seatsChanged(event);
  logger.info({ eventId: id }, 'event updated');
  return event;
}

export async function deleteEvent(id: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await lockEvent(tx, id);
    const active = await tx.reservation.count({ where: { eventId: id, status: { in: ['PENDING', 'CONFIRMED'] } } });
    if (active > 0) {
      throw conflict('EVENT_IN_USE', `This event has ${active} active reservation${active === 1 ? '' : 's'}. Cancel or complete them first.`);
    }
    await tx.event.delete({ where: { id } });
  });
  await invalidateEventPages();
  realtime.eventChanged(id, 'deleted');
  logger.info({ eventId: id }, 'event deleted');
}
