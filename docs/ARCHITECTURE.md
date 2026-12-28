# Architecture

Variant 1 (FA23-BCS-115: 5 % 4 = 1). Catalogue resource A is an **Event**, booking resource B is a **Reservation**, the 409 rule is **no seats left**, and the live event is **`seats:changed`**. The URIs stay `/resources` and `/bookings`, as fixed by the final exam paper.

Details: [data model](DATA_MODEL.md), [API contract](API_CONTRACT.md), [RBAC matrix](RBAC_MATRIX.md), [real-time events](REALTIME_EVENTS.md), [caching plan](CACHING_PLAN.md).

## 1. Application architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React pages] --> TQ[TanStack Query]
    TQ <--> SIO[Socket.IO client]
  end
  subgraph Web["apps/web: Next.js"]
    MW[middleware.ts<br/>correlation ID, page access]
    RSC[Server Components<br/>SSG, ISR, SSR]
    NA[NextAuth<br/>encrypted session cookie]
    BFF["/api/bff and /api/staff<br/>add token, re-check role"]
    WH["/api/health"]
  end
  subgraph Api["apps/api: Express"]
    MID[correlation, rate limit,<br/>authentication, RBAC, validation]
    SVC[Services<br/>events, reservations, users]
    CACHE[event-cache]
    RT[realtime]
  end
  SH[["packages/shared<br/>types, Zod schemas, status machine"]]
  TQ --> MW --> BFF --> MID
  UI --> MW --> RSC --> MID
  MW --> NA --> MID
  MW --> WH --> MID
  MID --> SVC
  SVC --> CACHE --> R[(Redis)]
  SVC --> P[(PostgreSQL)]
  SVC --> RT --> SIO
  RT <-->|adapter| R
  SH -.-> Web
  SH -.-> Api
```

- **Routes** translate HTTP, **services** hold the rules, **Prisma** is the only path to SQL.
- `packages/shared` is the single definition of the contract, so the form in the browser and the API validate with the same schema.
- The browser never holds the API access token. It stays in NextAuth's encrypted, HTTP-only cookie and is added by the web server.

## 2. Infrastructure architecture

```mermaid
flowchart TB
  U[Browser]
  subgraph Vercel
    subgraph Site["Project: apps/web"]
      CDN[CDN<br/>SSG and ISR pages]
      FN[Functions<br/>SSR, NextAuth, route handlers]
    end
    subgraph Service["Project: apps/api"]
      A1[API function, copy 1<br/>REST and WebSocket]
      A2[API function, copy n]
    end
  end
  PG[(Neon PostgreSQL)]
  KV[(Upstash Redis)]
  U -->|HTTPS| CDN --> FN
  FN -->|HTTPS + Bearer token| A1
  U <-->|WSS + 60-second ticket| A2
  A1 --> PG
  A2 --> PG
  A1 <-->|cache, login limit, live updates| KV
  A2 <-->|cache, login limit, live updates| KV
```

Vercel may run several copies of the API, and a user's socket can be on a different copy than the one handling a reservation. The Socket.IO Redis adapter passes every broadcast to all copies. The sockets use WebSocket only, because long polling would need every request of a client to reach the same copy.

A connection ends when the function reaches its time limit. The client reconnects with a new ticket and refetches its data. Setup: [DEPLOYMENT.md](DEPLOYMENT.md). Locally, one API process runs and Docker Compose supplies PostgreSQL and Redis.

## 3. Authentication flow

```mermaid
sequenceDiagram
  actor B as Browser
  participant W as Next.js (NextAuth)
  participant A as API
  participant D as PostgreSQL
  B->>W: username, password
  W->>A: POST /api/v1/auth/login
  A->>D: find user, compare bcrypt hash
  A-->>W: accessToken, user with role
  W-->>B: encrypted HTTP-only cookie
  B->>W: GET /api/bff/bookings/mine (cookie)
  W->>A: same call with Bearer token
  A->>D: load the user's current role
  A-->>B: own reservations
  Note over B,A: Socket: the browser asks for a 60-second ticket and connects with that
```

## 4. Reservation flow

```mermaid
sequenceDiagram
  actor S as Student
  participant Q as TanStack Query
  participant A as API
  participant D as PostgreSQL
  S->>Q: Reserve seats
  Q->>Q: save the list, insert a temporary row
  Q->>A: POST /api/v1/bookings
  A->>D: BEGIN, UPDATE seats WHERE open AND seats >= n
  alt a row was updated
    A->>D: INSERT reservation, COMMIT
    A->>A: invalidate cache, emit events
    A-->>Q: 201, replace the temporary row
  else nothing matched
    A->>D: ROLLBACK
    A-->>Q: 409 with a message
    Q->>Q: restore the saved list
    Q-->>S: message beside the form
  end
  Q->>A: refetch to confirm
```

## 5. Logging and correlation

The Next.js middleware takes `x-correlation-id` from the request or creates one, returns it in the response and forwards it. The route handlers log with a child logger bound to it and pass it to the API. There, `AsyncLocalStorage` and a Pino `mixin` add it to every line without any call site having to remember. See `evidence/logs.txt`.
