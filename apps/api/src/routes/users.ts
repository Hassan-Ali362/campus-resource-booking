import { Router } from 'express';
import { roleUpdateSchema } from '@campus/shared';
import { idParam, parseBody } from '../lib/http';
import { currentUser, requireRole } from '../middleware/auth';
import { changeRole, listUsers } from '../services/users';

/** Admin only. */
export const userRoutes = Router()
  .use(...requireRole('ADMIN'))
  .get('/', async (_req, res) => {
    res.json({ data: await listUsers() });
  })
  .patch('/:id/role', async (req, res) => {
    res.json({ data: await changeRole(currentUser(req).id, idParam(req), parseBody(roleUpdateSchema, req).role) });
  });
