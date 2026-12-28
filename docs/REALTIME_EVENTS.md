# Real-time event catalogue

Socket.IO on the API. Publisher: `apps/api/src/realtime.ts`, called by the services after the transaction commits. Subscriber: `apps/web/src/hooks/use-realtime.ts`. Transport: WebSocket only. The Redis adapter carries broadcasts between copies of the API.

| Event | Trigger | Payload | Receivers | Authorization |
|---|---|---|---|---|
| `seats:changed` | reservation created or cancelled; event updated | `{ eventId, seatsAvailable, capacity, status }` | everyone | public, no personal data |
| `event:changed` | event created, updated or deleted | `{ eventId, action }` | everyone | public |
| `reservation:changed` | reservation created or its status changed | `{ action, reservation }` | rooms `user:{ownerId}` and `staff` | valid ticket |

`seats:changed` is the event name required for Variant 1.

## Rooms

- The handshake may carry a 60-second ticket from `POST /auth/socket-ticket`. Without one the connection is a visitor and joins no room. An invalid one is rejected.
- The server chooses the rooms from the user in the database. Clients cannot ask to join one, so a student cannot listen to another.
- After a role change the server disconnects that user, and the new handshake assigns the right rooms.

```mermaid
sequenceDiagram
  participant S as Service
  participant D as PostgreSQL
  participant IO as Socket.IO
  participant E as Everyone
  participant O as Owner
  participant T as Staff
  S->>D: COMMIT
  S->>IO: seats:changed
  Note over IO: Redis adapter shares it with all API copies
  IO-->>E: new seat count
  S->>IO: reservation:changed to user:{id} and staff
  IO-->>O: own reservation
  IO-->>T: management update
```

## In the browser

`seats:changed` patches the cached events. The other two refetch the affected queries. After a reconnection every active query is refetched, because events missed while offline are not replayed.

Verified by `apps/api/test/realtime.test.ts` (another student and a visitor receive no reservation, also across two copies of the API) and the third test in `e2e/booking.spec.ts`.
