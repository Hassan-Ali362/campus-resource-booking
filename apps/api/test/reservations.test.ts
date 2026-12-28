import request from 'supertest';
import type { ReservationStatus } from '@campus/shared';
import { app, book, makeEvent, makeUser, seatsLeft } from './helpers';

const URL = '/api/v1/bookings';
const setStatus = (auth: { authorization: string }, id: string, status: ReservationStatus) =>
  request(app).patch(`${URL}/${id}/status`).set(auth).send({ status });
const cancel = (auth: { authorization: string }, id: string) => request(app).patch(`${URL}/${id}/cancel`).set(auth);

describe('reservations (booking resource)', () => {
  it('creates a pending reservation, takes the seats and lists it under /mine', async () => {
    const event = await makeEvent({ capacity: 5 });
    const { auth } = await makeUser('STUDENT');
    const res = await book(auth, event.id, 2);
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ status: 'PENDING', seats: 2, resourceId: event.id });
    expect(await seatsLeft(event.id)).toBe(3);
    const mine = await request(app).get(`${URL}/mine`).set(auth);
    expect(mine.body.data.map((r: { id: string }) => r.id)).toEqual([res.body.data.id]);
  });

  it('answers 409 with a readable message when no seats are left', async () => {
    const event = await makeEvent({ capacity: 2 });
    const { auth } = await makeUser('STUDENT');
    const partial = await book(auth, event.id, 3);
    expect(partial.status).toBe(409);
    expect(partial.body.error).toMatchObject({ code: 'NO_SEATS_LEFT' });
    expect(partial.body.error.message).toContain('only 2 of 2 remain');
    await book(auth, event.id, 2);
    const full = await book(auth, event.id, 1);
    expect(full.status).toBe(409);
    expect(full.body.error.message).toBe(`No seats left for “${event.title}”.`);
  });

  it('never oversells when 20 students race for 5 seats', async () => {
    const event = await makeEvent({ capacity: 5 });
    const students = await Promise.all(Array.from({ length: 20 }, () => makeUser('STUDENT')));
    const statuses = (await Promise.all(students.map((s) => book(s.auth, event.id)))).map((r) => r.status);
    expect(statuses.filter((s) => s === 201)).toHaveLength(5);
    expect(statuses.filter((s) => s === 409)).toHaveLength(15);
    expect(await seatsLeft(event.id)).toBe(0);
  });

  it('returns the seats exactly once when a cancellation is sent twice at the same time', async () => {
    const event = await makeEvent({ capacity: 5 });
    const { auth } = await makeUser('STUDENT');
    const { body } = await book(auth, event.id, 2);
    const statuses = (await Promise.all([cancel(auth, body.data.id), cancel(auth, body.data.id)])).map((r) => r.status);
    expect(statuses.sort()).toEqual([200, 409]);
    expect(await seatsLeft(event.id)).toBe(5);
  });

  it('refuses closed, past and unknown events', async () => {
    const { auth } = await makeUser('STUDENT');
    const closed = await makeEvent({ status: 'CLOSED' });
    const past = await makeEvent({ startsAt: new Date(Date.now() - 1000).toISOString() });
    expect((await book(auth, closed.id)).body.error.code).toBe('EVENT_CLOSED');
    expect((await book(auth, past.id)).body.error.code).toBe('EVENT_STARTED');
    expect((await book(auth, 'missing')).status).toBe(404);
  });

  it('answers 422 for invalid input, 401 for visitors and 403 for staff', async () => {
    const event = await makeEvent();
    const [student, staff] = await Promise.all([makeUser('STUDENT'), makeUser('STAFF')]);
    expect((await request(app).post(URL).set(student.auth).send({})).status).toBe(422);
    expect((await book(student.auth, event.id, 0)).status).toBe(422);
    expect((await request(app).post(URL).send({ resourceId: event.id, seats: 1 })).status).toBe(401);
    expect((await book(staff.auth, event.id)).status).toBe(403);
  });

  it('keeps one student out of another student’s reservations', async () => {
    const event = await makeEvent();
    const [owner, other] = await Promise.all([makeUser('STUDENT'), makeUser('STUDENT')]);
    const { body } = await book(owner.auth, event.id);
    expect((await cancel(other.auth, body.data.id)).status).toBe(403);
    expect((await request(app).get(`${URL}/mine`).set(other.auth)).body.data).toEqual([]);
    expect((await request(app).get(URL).set(other.auth)).status).toBe(403);
    expect((await request(app).get(`/api/v1/resources/${event.id}/bookings`).set(other.auth)).status).toBe(403);
    expect((await setStatus(other.auth, body.data.id, 'CONFIRMED')).status).toBe(403);
  });

  it('lets staff list every reservation and those of one event through the nested URI', async () => {
    const [first, second] = await Promise.all([makeEvent(), makeEvent()]);
    const [student, staff] = await Promise.all([makeUser('STUDENT'), makeUser('STAFF')]);
    await book(student.auth, first.id);
    await book(student.auth, second.id);
    const nested = await request(app).get(`/api/v1/resources/${first.id}/bookings`).set(staff.auth);
    expect(nested.body.meta.total).toBe(1);
    expect(nested.body.data[0]).toMatchObject({ resourceId: first.id, student: { username: student.username } });
    const all = await request(app).get(URL).set(staff.auth);
    expect(all.body.meta.total).toBeGreaterThanOrEqual(2);
    expect((await request(app).get('/api/v1/resources/missing/bookings').set(staff.auth)).status).toBe(404);
  });

  it('only moves status forward', async () => {
    const event = await makeEvent();
    const [student, staff] = await Promise.all([makeUser('STUDENT'), makeUser('STAFF')]);
    const { body } = await book(student.auth, event.id);
    const move = async (status: ReservationStatus) => (await setStatus(staff.auth, body.data.id, status)).status;
    expect(await move('COMPLETED')).toBe(409); // cannot skip CONFIRMED
    expect(await move('CONFIRMED')).toBe(200);
    expect(await move('PENDING')).toBe(409); // cannot go back
    expect(await move('COMPLETED')).toBe(200);
    expect(await move('CANCELLED')).toBe(409); // terminal
    expect((await cancel(student.auth, body.data.id)).status).toBe(409);
  });
});

describe('admin', () => {
  it('manages roles, which staff cannot do', async () => {
    const [admin, staff, student] = await Promise.all([makeUser('ADMIN'), makeUser('STAFF'), makeUser('STUDENT')]);
    const setRole = (auth: { authorization: string }, id: string) => request(app).patch(`/api/v1/users/${id}/role`).set(auth).send({ role: 'STAFF' });
    expect((await request(app).get('/api/v1/users').set(staff.auth)).status).toBe(403);
    expect((await setRole(staff.auth, student.id)).status).toBe(403);
    expect((await setRole(admin.auth, student.id)).body.data.role).toBe('STAFF');
    expect((await setRole(admin.auth, admin.id)).status).toBe(409);
  });
});
