# REST API contract

Base path `/api/v1`. JSON in both directions. Authentication: `Authorization: Bearer <accessToken>`. Every response carries `x-correlation-id`.

| Method | URI | Who | Success | Errors |
|---|---|---|---|---|
| POST | `/auth/login` | public | 200 `{ accessToken, user }` | 401, 422, 429 |
| POST | `/auth/socket-ticket` | signed in | 200 `{ ticket }` | 401 |
| GET | `/resources?page=&limit=&q=` | public | 200 `{ data, meta }`, header `x-cache` | 400 |
| GET | `/resources/:id` | public | 200 `{ data }` | 404 |
| POST | `/resources` | staff, admin | 201 `{ data }`, `Location` | 401, 403, 422 |
| PUT | `/resources/:id` | staff, admin | 200 `{ data }` | 401, 403, 404, 409, 422 |
| PATCH | `/resources/:id` | staff, admin | 200 `{ data }` | 401, 403, 404, 409, 422 |
| DELETE | `/resources/:id` | staff, admin | 200 `{ data: { id } }` | 401, 403, 404, 409 |
| GET | `/resources/:id/bookings` | staff, admin | 200 `{ data, meta }` | 401, 403, 404 |
| POST | `/bookings` | student | 201 `{ data }` | 401, 403, 404, 409, 422 |
| GET | `/bookings/mine` | student | 200 `{ data }` | 401, 403 |
| GET | `/bookings?page=&limit=&status=&resourceId=` | staff, admin | 200 `{ data, meta }` | 400, 401, 403 |
| PATCH | `/bookings/:id/status` | staff, admin | 200 `{ data }` | 401, 403, 404, 409, 422 |
| PATCH | `/bookings/:id/cancel` | student, owner | 200 `{ data }` | 401, 403, 404, 409 |
| GET | `/users` | admin | 200 `{ data }` | 401, 403 |
| PATCH | `/users/:id/role` | admin | 200 `{ data }` | 401, 403, 404, 409, 422 |

Outside the versioned path, `GET /api/health` answers 200 or 503.

## Bodies

```jsonc
// POST /auth/login
{ "username": "student1", "password": "pass1234" }
// POST and PUT /resources (PATCH takes any non-empty subset)
{ "title": "…", "description": "…", "category": "…", "venue": "…",
  "startsAt": "2027-02-18T05:00:00Z", "endsAt": "2027-02-18T08:00:00Z", "capacity": 40, "status": "OPEN" }
// POST /bookings: 1 to 5 seats
{ "resourceId": "…", "seats": 2 }
// PATCH /bookings/:id/status
{ "status": "CONFIRMED" }
// meta of a list
{ "page": 1, "limit": 9, "total": 12, "totalPages": 2 }
```

## Errors

```json
{ "error": { "code": "NO_SEATS_LEFT", "message": "No seats left for “One-to-One CV Clinic”.", "correlationId": "…" } }
```

A 422 also has `details: [{ field, message }]`.

| Status | Meaning here |
|---|---|
| 400 | malformed JSON or an unusable query string |
| 401 | no token, or it is invalid or expired |
| 403 | wrong role, or another student's reservation |
| 404 | unknown event, reservation, user or route |
| 409 | `NO_SEATS_LEFT`, `EVENT_CLOSED`, `EVENT_STARTED`, `INVALID_TRANSITION`, `EVENT_IN_USE`, `CAPACITY_BELOW_RESERVED`, `OWN_ROLE` |
| 422 | well-formed JSON that breaks a field rule |
| 429 | 10 failed sign-ins for one username and address within 15 minutes, counted in Redis |
| 500 | unexpected; details only in the log |

Schemas: `packages/shared/src/schemas.ts`.
