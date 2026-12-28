import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { io as connect, type Socket } from 'socket.io-client';
import type { ReservationChangedPayload, SeatsChangedPayload } from '@campus/shared';
import { attachRealtime, createRealtimeServer } from '../src/realtime';
import { app, book, makeEvent, makeUser } from './helpers';

let server: Server;
let otherServer: Server;
let main: ReturnType<typeof attachRealtime>;
let other: ReturnType<typeof createRealtimeServer>;
const sockets: Socket[] = [];

beforeAll(async () => {
  server = createServer(app);
  main = attachRealtime(server);
  // A second copy of the API, as the host may run. It never publishes by itself.
  otherServer = createServer(app);
  other = createRealtimeServer(otherServer);
  await Promise.all([server, otherServer].map((s) => new Promise<void>((resolve) => s.listen(0, resolve))));
});
afterAll(async () => {
  sockets.forEach((s) => s.disconnect());
  await Promise.all([main.close(), other.close()]);
});

/** Goes through the real ticket endpoint, like the browser does. */
async function listen(auth?: { authorization: string }, target = server) {
  const ticket = auth && (await request(app).post('/api/v1/auth/socket-ticket').set(auth)).body.ticket;
  const socket = connect(`http://localhost:${(target.address() as AddressInfo).port}`, { transports: ['websocket'], auth: { ticket }, forceNew: true });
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
    (main.io.to(socket.id as string) as unknown as { emit(name: string): void }).emit(marker);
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

  it('reaches sockets connected to another copy of the API, with the same privacy', async () => {
    const event = await makeEvent({ capacity: 4 });
    const [owner, student] = await Promise.all([makeUser('STUDENT'), makeUser('STUDENT')]);
    const [ownerS, studentS] = await Promise.all([listen(owner.auth, otherServer), listen(student.auth, otherServer)]);
    // Broadcasts are only shared once the copies have found each other.
    while ((await main.io.of('/').adapter.serverCount()) < 2) await new Promise((resolve) => setTimeout(resolve, 50));

    await book(owner.auth, event.id);
    while (ownerS.reservations.length === 0 || studentS.seats.length === 0) await new Promise((resolve) => setTimeout(resolve, 20));

    expect(studentS.seats).toEqual([{ eventId: event.id, seatsAvailable: 3, capacity: 4, status: 'OPEN' }]);
    await new Promise((resolve) => setTimeout(resolve, 300)); // time for a leak to show
    expect(studentS.reservations).toEqual([]);
  });

  it('rejects an invalid ticket', async () => {
    const socket = connect(`http://localhost:${(server.address() as AddressInfo).port}`, {
      transports: ['websocket'],
      auth: { ticket: 'forged' }, forceNew: true,
    });
    sockets.push(socket);
    const error = await new Promise<Error>((resolve) => socket.once('connect_error', resolve));
    expect(error.message).toBe('UNAUTHENTICATED');
  });
});
