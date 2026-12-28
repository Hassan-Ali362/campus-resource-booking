# CUI Campus Resource Booking Service

Staff publish campus events, students reserve seats, staff approve the reservations, and everyone sees the remaining seats live.

**Hassan Ali, FA23-BCS-115.** CSC337 Advanced Web Technologies, midterm and final. Variant 1 (5 % 4 = 1): Event / Reservation / "No seats left" / `seats:changed`.

| | |
|---|---|
| Live site | https://campus-booking-web.vercel.app |
| Live health | https://campus-booking-web.vercel.app/api/health |

## Features

- **Students** browse and search events, reserve 1 to 5 seats, follow the status and cancel. The list updates optimistically and rolls back if the API refuses.
- **Staff** create, edit, close and delete events, filter reservations by event or status, and move them forward.
- **Admins** can also change account roles.
- Seat counts and reservation updates arrive over Socket.IO. A student only receives their own reservations.
- Simultaneous requests cannot oversell an event.

## Stack

Next.js 15 (App Router), TypeScript, Tailwind CSS 4, TanStack Query 5, NextAuth 4 · Express 5, Prisma 6, PostgreSQL 17, Redis 8, Socket.IO 4, Zod 4, Pino 9 · Jest 30, React Testing Library, Playwright

## Structure

```
apps/web          Next.js site (src/app routes, components, hooks, lib)
apps/api          Express API (src/routes, services, middleware, lib), prisma/, test/
packages/shared   Types, Zod schemas, status rules and event names used by both
e2e               Playwright tests
docs              Architecture, contract, RBAC, events, caching, deployment, audit
evidence          Test screenshot, correlated logs, build output, screenshots of the local pages (screens) and the live site (live)
scripts           Evidence capture
DECISIONS.md      Rendering strategy per page
```

Architecture and diagrams: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Run it locally

Needs Node.js 20.12 or newer and Docker. Commands run from the repository root.

```bash
npm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

Fill in `JWT_SECRET`, `ADMIN_PASSWORD` and `NEXTAUTH_SECRET`; the example files show how to generate them. Then:

```bash
npm run infra:up      # PostgreSQL on 5433, Redis on 6380
npm run db:generate -w @campus/api
npm run db:migrate
npm run db:seed       # test accounts and 12 events
npm run dev:api       # http://localhost:4000
npm run dev:web       # http://localhost:3001, in a second terminal
```

### Accounts

| Role | Username | Password |
|---|---|---|
| Student | `student1` (also `student2`) | `pass1234` |
| Staff | `staff1` | `pass1234` |
| Admin | `ADMIN_USERNAME`, default `admin1` | your `ADMIN_PASSWORD` |

### Environment variables

| Name | App | Purpose |
|---|---|---|
| `DATABASE_URL`, `REDIS_URL` | api | connections |
| `JWT_SECRET` | api | signs tokens, at least 32 characters |
| `CORS_ORIGINS` | api | sites whose pages may call the REST API directly, comma-separated; the website itself does not need it |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | api | seeded admin; skipped without a password |
| `PORT`, `LOG_LEVEL`, `LIST_CACHE_TTL_SECONDS`, `REDIS_TIMEOUT_MS` | api | optional |
| `API_BASE_URL` | web, server only | where the API is |
| `NEXTAUTH_URL`, `NEXTAUTH_SECRET` | web, server only | session cookie |
| `NEXT_PUBLIC_API_BASE_URL` | web, public | socket address |

## Tests

```bash
npm test              # 6 component and 30 API integration tests; needs infra:up
npm run test:web      # component tests only, no database needed
npm run test:e2e      # 7 browser tests on production builds and a separate database
npm run typecheck
npm run lint
```

On Windows the E2E tests use the installed Edge. Elsewhere run `npx playwright install chromium` once.

Every push runs all of these on [GitHub Actions](https://github.com/Hassan-Ali362/campus-resource-booking/actions/workflows/ci.yml).

## Health and logs

```bash
curl -i -H "x-correlation-id: exam-FA23-BCS-115" http://localhost:3001/api/health
```

Answers 200 when healthy and 503 when the API or its database is down. The ID appears in the response header and in every log line of that request, in both apps ([evidence/logs.txt](evidence/logs.txt)).

## API

`POST /api/v1/auth/login` · `GET|POST /api/v1/resources` · `GET|PUT|PATCH|DELETE /api/v1/resources/:id` · `GET /api/v1/resources/:id/bookings` · `GET|POST /api/v1/bookings` · `GET /api/v1/bookings/mine` · `PATCH /api/v1/bookings/:id/status` · `PATCH /api/v1/bookings/:id/cancel`

Full contract: [docs/API_CONTRACT.md](docs/API_CONTRACT.md).

## Deployment

Two Vercel projects, one for the site and one for the API, with Neon PostgreSQL and Upstash Redis: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
