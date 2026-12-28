import request from 'supertest';
import { app, book, eventInput, makeEvent, makeUser, seatsLeft } from './helpers';

const URL = '/api/v1/resources';

describe('events (catalogue resource)', () => {
  it('lets staff create, replace, patch and delete', async () => {
    const { auth } = await makeUser('STAFF');
    const created = await request(app).post(URL).set(auth).send(eventInput({ capacity: 20 }));
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ capacity: 20, seatsAvailable: 20, status: 'OPEN' });
    const url = `${URL}/${created.body.data.id}`;

    const replaced = await request(app).put(url).set(auth).send(eventInput({ title: 'Replaced title' }));
    expect(replaced.body.data.title).toBe('Replaced title');
    const patched = await request(app).patch(url).set(auth).send({ venue: 'New hall' });
    expect(patched.body.data).toMatchObject({ venue: 'New hall', title: 'Replaced title' });

    expect((await request(app).delete(url).set(auth)).status).toBe(200);
    expect((await request(app).get(url)).status).toBe(404);
  });

  it('is public to read, but refuses writes from visitors (401) and students (403)', async () => {
    const event = await makeEvent();
    const { auth } = await makeUser('STUDENT');
    expect((await request(app).get(`${URL}/${event.id}`)).status).toBe(200);
    expect((await request(app).post(URL).send(eventInput())).status).toBe(401);
    expect((await request(app).post(URL).set(auth).send(eventInput())).status).toBe(403);
    expect((await request(app).put(`${URL}/${event.id}`).set(auth).send(eventInput())).status).toBe(403);
    expect((await request(app).patch(`${URL}/${event.id}`).set(auth).send({ venue: 'Mine' })).status).toBe(403);
    expect((await request(app).delete(`${URL}/${event.id}`).set(auth)).status).toBe(403);
  });

  it('answers 422 with field details for invalid input', async () => {
    const { auth } = await makeUser('STAFF');
    const { startsAt } = eventInput();
    const res = await request(app).post(URL).set(auth).send(eventInput({ endsAt: startsAt }));
    expect(res.status).toBe(422);
    expect(res.body.error.details).toEqual([{ field: 'endsAt', message: 'The end must be after the start' }]);
    expect((await request(app).post(URL).set(auth).send(eventInput({ capacity: 0 }))).status).toBe(422);
  });

  it('searches and paginates', async () => {
    const { auth } = await makeUser('STAFF');
    const venue = `Hall-${Date.now()}`;
    for (let i = 0; i < 3; i += 1) await request(app).post(URL).set(auth).send(eventInput({ venue }));
    const res = await request(app).get(URL).query({ q: venue.toLowerCase(), page: 2, limit: 2 });
    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
    expect((await request(app).get(URL).query({ page: 'abc' })).status).toBe(400);
  });

  it('serves repeat listings from Redis and refreshes them as soon as a seat is booked', async () => {
    const event = await makeEvent({ capacity: 5 });
    const student = await makeUser('STUDENT');
    const list = () => request(app).get(URL).query({ q: event.title });

    expect((await list()).headers['x-cache']).toBe('MISS');
    expect((await list()).headers['x-cache']).toBe('HIT');
    expect((await book(student.auth, event.id, 2)).status).toBe(201);

    const after = await list();
    expect(after.headers['x-cache']).toBe('MISS');
    expect(after.body.data[0].seatsAvailable).toBe(3);
  });

  it('keeps reserved seats when capacity changes and never drops below them', async () => {
    const event = await makeEvent({ capacity: 10 });
    const [staff, student] = await Promise.all([makeUser('STAFF'), makeUser('STUDENT')]);
    await book(student.auth, event.id, 4);
    const patch = (capacity: number) => request(app).patch(`${URL}/${event.id}`).set(staff.auth).send({ capacity });
    expect((await patch(3)).status).toBe(409);
    expect((await patch(6)).status).toBe(200);
    expect(await seatsLeft(event.id)).toBe(2);
  });

  it('refuses to delete an event with active reservations', async () => {
    const event = await makeEvent();
    const [staff, student] = await Promise.all([makeUser('STAFF'), makeUser('STUDENT')]);
    const { body } = await book(student.auth, event.id);
    const remove = () => request(app).delete(`${URL}/${event.id}`).set(staff.auth);
    expect((await remove()).status).toBe(409);
    await request(app).patch(`/api/v1/bookings/${body.data.id}/cancel`).set(student.auth);
    expect((await remove()).status).toBe(200);
  });
});
