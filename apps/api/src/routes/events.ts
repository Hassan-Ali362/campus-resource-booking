import { Router } from 'express';
import { eventInputSchema, eventListQuerySchema, eventPatchSchema, reservationListQuerySchema } from '@campus/shared';
import { idParam, parseBody, parseQuery } from '../lib/http';
import { requireRole } from '../middleware/auth';
import { createEvent, deleteEvent, getEvent, listEvents, updateEvent } from '../services/events';
import { listReservations } from '../services/reservations';

const managers = requireRole('STAFF', 'ADMIN');

export const eventRoutes = Router()
  .get('/', async (req, res) => {
    const { result, cache } = await listEvents(parseQuery(eventListQuerySchema, req));
    res.set('x-cache', cache).json(result);
  })
  .get('/:id', async (req, res) => {
    res.json({ data: await getEvent(idParam(req)) });
  })
  .post('/', ...managers, async (req, res) => {
    const event = await createEvent(parseBody(eventInputSchema, req));
    res.status(201).location(`/api/v1/resources/${event.id}`).json({ data: event });
  })
  .put('/:id', ...managers, async (req, res) => {
    res.json({ data: await updateEvent(idParam(req), parseBody(eventInputSchema, req)) });
  })
  .patch('/:id', ...managers, async (req, res) => {
    res.json({ data: await updateEvent(idParam(req), parseBody(eventPatchSchema, req)) });
  })
  .delete('/:id', ...managers, async (req, res) => {
    const id = idParam(req);
    await deleteEvent(id);
    res.json({ data: { id } });
  })
  .get('/:id/bookings', ...managers, async (req, res) => {
    const query = parseQuery(reservationListQuerySchema, req);
    const event = await getEvent(idParam(req)); // 404 for an unknown event, not an empty list
    res.json(await listReservations({ ...query, resourceId: event.id }));
  });
