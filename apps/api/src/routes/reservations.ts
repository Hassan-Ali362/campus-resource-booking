import { Router } from 'express';
import { reservationInputSchema, reservationListQuerySchema, statusUpdateSchema } from '@campus/shared';
import { idParam, parseBody, parseQuery } from '../lib/http';
import { currentUser, requireRole } from '../middleware/auth';
import {
  cancelOwnReservation,
  createReservation,
  listOwnReservations,
  listReservations,
  setReservationStatus,
} from '../services/reservations';

const student = requireRole('STUDENT');
const managers = requireRole('STAFF', 'ADMIN');

export const reservationRoutes = Router()
  .post('/', ...student, async (req, res) => {
    const reservation = await createReservation(currentUser(req).id, parseBody(reservationInputSchema, req));
    res.status(201).json({ data: reservation });
  })
  .get('/mine', ...student, async (req, res) => {
    res.json({ data: await listOwnReservations(currentUser(req).id) });
  })
  .get('/', ...managers, async (req, res) => {
    res.json(await listReservations(parseQuery(reservationListQuerySchema, req)));
  })
  .patch('/:id/status', ...managers, async (req, res) => {
    const { status } = parseBody(statusUpdateSchema, req);
    res.json({ data: await setReservationStatus(idParam(req), status) });
  })
  .patch('/:id/cancel', ...student, async (req, res) => {
    res.json({ data: await cancelOwnReservation(idParam(req), currentUser(req).id) });
  });
