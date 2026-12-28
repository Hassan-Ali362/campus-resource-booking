# Data model

```mermaid
erDiagram
  USER ||--o{ RESERVATION : makes
  EVENT ||--o{ RESERVATION : receives
  USER {
    string id PK
    string username UK
    string passwordHash "bcrypt, cost 12"
    string name
    enum role "STUDENT, STAFF, ADMIN"
    datetime createdAt
    datetime updatedAt
  }
  EVENT {
    string id PK
    string title
    string description
    string category
    string venue
    datetime startsAt
    datetime endsAt "after startsAt"
    int capacity "above 0"
    int seatsAvailable "0 to capacity"
    enum status "OPEN, CLOSED"
    datetime createdAt
    datetime updatedAt
  }
  RESERVATION {
    string id PK
    int seats "above 0"
    enum status "PENDING, CONFIRMED, COMPLETED, CANCELLED"
    string eventId FK
    string userId FK
    datetime createdAt
    datetime updatedAt
  }
```

Source: `apps/api/prisma/schema.prisma` and `apps/api/prisma/migrations`.

## Status lifecycle

```mermaid
stateDiagram-v2
  [*] --> PENDING
  PENDING --> CONFIRMED
  PENDING --> CANCELLED
  CONFIRMED --> COMPLETED
  CONFIRMED --> CANCELLED
  COMPLETED --> [*]
  CANCELLED --> [*]
```

Defined once in `packages/shared/src/domain.ts` (`ALLOWED_TRANSITIONS`) and used by the API and the staff console. A cancellation returns its seats; a completed reservation keeps them.

## Integrity

- `seatsAvailable` is stored so that checking and taking seats is one conditional `UPDATE`. PostgreSQL serialises writers on that row, so simultaneous requests cannot oversell.
- A status change has the current status in its `WHERE` clause, so a double cancellation cannot return seats twice.
- Changing capacity and deleting an event first lock the row with `SELECT … FOR UPDATE`.
- CHECK constraints keep `0 <= seatsAvailable <= capacity`, `endsAt > startsAt` and `seats > 0` even if the code is wrong.
- An event with active reservations cannot be deleted. Deleting it later removes its finished ones (`ON DELETE CASCADE`).

| Index | Serves |
|---|---|
| `Event(startsAt, id)` | the ordered, paginated catalogue |
| `Reservation(userId, createdAt)` | a student's own list |
| `Reservation(eventId, status)` | the nested staff list and the check for active reservations |
| `Reservation(status, createdAt)` | the staff status filter |
