import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { io as connect, type Socket } from 'socket.io-client';
import type { ReservationChangedPayload, SeatsChangedPayload } from '@campus/shared';
import { attachRealtime } from '../src/realtime';
import { app, book, makeEvent, makeUser } from './helpers';

let server: Server;
let io: ReturnType<typeof attachRealtime>;
const sockets: Socket[] = [];

beforeAll(async () => {
  server = createServer(app);
  io = attachRealtime(server);
  await new Promise<void>((resolve) => server.listen(0, resolve));
});
afterAll(async () => {
  sockets.forEach((s) => s.disconnect());
  await io.close();
});

/** Goes through the real ticket endpoint, like the browser does. */
async function listen(auth?: { authorization: string }) {
  const ticket = auth && (await request(app).post('/api/v1/auth/socket-ticket').set(auth)).body.ticket;
  const socket = connect(`http://localhost:${(server.address() as AddressInfo).port}`, { auth: { ticket }, forceNew: true });
  sockets.push(socket);
  const seats: SeatsChangedPayload[] = [];
  const reservations: ReservationChangedPayload[] = [];
  socket.on('seats:changed', (p) => seats.push(p));
  socket.on('reservation:changed', (p) => reservations.push(p));
  await new Promise<void>((resolve, reject) => socket.once('connect', resolve).once('connect_error', reject));
  /** A round trip through the server: everything emitted earlier has arrived. */
  const settled = async () => {
    const marker = `marker-${socket.id}`;
    const arrived = new Promise<void>((resolve) => socket.once(marker, () => resolve()));
    (io.to(socket.id as string) as unknown as { emit(name: string): void }).emit(marker);
    await arrived;
  };
  return { seats, reservations, settled };
}

describe('realtime', () => {
  it('sends seats to everyone but a reservation only to its owner and staff', async () => {
    const event = await makeEvent({ capacity: 4 });
    const [owner, other, staff] = await Promise.all([makeUser('STUDENT'), makeUser('STUDENT'), makeUser('STAFF')]);
    const [ownerS, otherS, staffS, visitorS] = await Promise.all([listen(owner.auth), listen(other.auth), listen(staff.auth), listen()]);
    const all = [ownerS, otherS, staffS, visitorS];

    const { body } = await book(owner.auth, event.id, 3);
    await Promise.all(all.map((s) => s.settled()));

    for (const s of all) {
      expect(s.seats).toEqual([{ eventId: event.id, seatsAvailable: 1, capacity: 4, status: 'OPEN' }]);
    }
    expect(ownerS.reservations).toHaveLength(1);
    expect(ownerS.reservations[0]).toMatchObject({ action: 'created', reservation: { id: body.data.id } });
    expect(staffS.reservations).toHaveLength(1);
    expect(otherS.reservations).toEqual([]);
    expect(visitorS.reservations).toEqual([]);
  });

  it('rejects an invalid ticket', async () => {
    const socket = connect(`http://localhost:${(server.address() as AddressInfo).port}`, { auth: { ticket: 'forged' }, forceNew: true });
    sockets.push(socket);
    const error = await new Promise<Error>((resolve) => socket.once('connect_error', resolve));
    expect(error.message).toBe('UNAUTHENTICATED');
  });
});
