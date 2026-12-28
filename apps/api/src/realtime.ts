import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import {
  isManager,
  REALTIME,
  type EventChangedPayload,
  type EventDto,
  type ReservationChangedPayload,
  type ServerToClientEvents,
} from '@campus/shared';
import { config } from './config';
import { prisma } from './lib/db';
import { logger } from './lib/logger';
import { verifyToken } from './lib/tokens';

const userRoom = (userId: string) => `user:${userId}`;
const STAFF_ROOM = 'staff';

type NoEvents = Record<string, never>;
let io: Server<NoEvents, ServerToClientEvents> | undefined;

export function attachRealtime(server: HttpServer) {
  io = new Server<NoEvents, ServerToClientEvents>(server, { cors: { origin: config.CORS_ORIGINS } });

  // Visitors may connect without a ticket and only get public broadcasts.
  // A ticket that is present must be valid. Rooms are chosen here, never by the client.
  io.use(async (socket, next) => {
    try {
      const ticket: unknown = socket.handshake.auth.ticket;
      if (ticket === undefined || ticket === null) return next();
      const userId = typeof ticket === 'string' ? verifyToken(ticket, 'socket') : null;
      const user = userId ? await prisma.user.findUnique({ where: { id: userId } }) : null;
      if (!user) return next(new Error('UNAUTHENTICATED'));
      await socket.join(userRoom(user.id));
      if (isManager(user.role)) await socket.join(STAFF_ROOM);
      next();
    } catch (err) {
      logger.error({ err }, 'socket handshake failed');
      next(new Error('UNAVAILABLE'));
    }
  });
  return io;
}

/** Call these only after the transaction has committed. */
export const realtime = {
  seatsChanged({ id, seatsAvailable, capacity, status }: EventDto): void {
    io?.emit(REALTIME.seatsChanged, { eventId: id, seatsAvailable, capacity, status });
  },
  eventChanged(eventId: string, action: EventChangedPayload['action']): void {
    io?.emit(REALTIME.eventChanged, { eventId, action });
  },
  reservationChanged(ownerId: string, payload: ReservationChangedPayload): void {
    io?.to([userRoom(ownerId), STAFF_ROOM]).emit(REALTIME.reservationChanged, payload);
  },
  /** Forces a new handshake so room membership matches the new role. */
  dropUser(userId: string): void {
    io?.in(userRoom(userId)).disconnectSockets();
  },
};
