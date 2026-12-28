# Requirement traceability

Sources: *CSC337 Advanced Web Technologies Lab Midterm* and *CSC337 Lab Final Term Exam*. Variant: FA23-BCS-11**5**, 5 % 4 = **1**. Status is recorded in [FINAL_AUDIT.md](FINAL_AUDIT.md).

## Midterm (the paper gives no marks per item)

| ID | Requirement | Implementation | Verified by |
|---|---|---|---|
| M1 | Staff have full CRUD on A, students read only | `apps/api/src/routes/events.ts`, `services/events.ts` | `events.test.ts` |
| M2 | A student creates B, and reads or cancels only their own | `routes/reservations.ts`, `services/reservations.ts` | `reservations.test.ts` |
| M3 | Staff list all B, and the B of one A by nested URI | `GET /bookings`, `GET /resources/:id/bookings` | `reservations.test.ts` |
| M4 | B moves forward only | `packages/shared/src/domain.ts`, `changeStatus` | `reservations.test.ts` |
| M5 | Breaking the capacity rule returns 409 | `createReservation` | `reservations.test.ts`, including 20 students for 5 seats |
| M6 | Browsing A is cached | `services/event-cache.ts` | `events.test.ts` |
| M7 | Own booking updates are private, availability is public | `apps/api/src/realtime.ts` | `realtime.test.ts`, E2E |
| M8 | Application and infrastructure diagrams | `ARCHITECTURE.md` | reading |
| M9 | Data model | `DATA_MODEL.md`, `schema.prisma` | reading |
| M10 | API contract sheet | `API_CONTRACT.md` | reading |
| M11 | Auth and RBAC matrix | `RBAC_MATRIX.md` | reading |
| M12 | Real-time event catalogue | `REALTIME_EVENTS.md` | reading |
| M13 | Caching plan | `CACHING_PLAN.md` | reading |

## Final (26 marks)

| ID | Requirement | Marks | Implementation in `apps/web` | Verified by |
|---|---|:-:|---|---|
| F0 | Name and registration number in every footer | rule | `components/site-footer.tsx`, `app/layout.tsx`, `app/global-error.tsx` | E2E on six pages |
| Q1 | App Router, TypeScript, Tailwind; four routes; custom 404; shared layout; SSG, ISR, SSR, Client Component; `DECISIONS.md` | 7 | `src/app/**`, `/DECISIONS.md` | build output, headers, E2E |
| Q2a-1 | Dashboard list with TanStack Query, loading and error states | 2 | `app/dashboard/page.tsx`, `hooks/use-reservations.ts` | E2E |
| Q2a-2 | Optimistic create with rollback | 2 | `useCreateReservation` | `booking-form.test.tsx` |
| Q2a-3 | 409 message from the API beside the form | 1 | `components/booking-form.tsx` | `booking-form.test.tsx`, E2E |
| Q2b-1 | NextAuth Credentials calls the login endpoint; role in the session | 1 | `lib/auth-options.ts` | E2E |
| Q2b-2 | Middleware protects `/dashboard` and `/staff` | 1 | `src/middleware.ts` | E2E |
| Q2b-3 | Role checked again on the server | 1 | `app/staff/page.tsx`, `app/api/staff/[...path]/route.ts` | E2E, 401 and 403 |
| Q3-1 | Two component tests | 2 | `test/*.test.tsx` (six tests) | `npm test` |
| Q3-2 | One Playwright test: sign in, book, see it listed | 2 | `/e2e/booking.spec.ts` | `npm run test:e2e` |
| Q3-3 | `evidence/tests.png` | 1 | `/evidence/tests.png` | viewing |
| Q4-1 | `/api/health`, 200 or 503 | 1.5 | `app/api/health/route.ts` | curl with the API up and down |
| Q4-2 | Pino, correlation ID, two log lines, `evidence/logs.txt` | 2.5 | `lib/logger.ts`, `src/middleware.ts`, API `lib/logger.ts` | `/evidence/logs.txt` |
| Q4-3 | Vercel deployment with the API URL as an environment variable | 2 | `/apps/api/vercel.json`, `DEPLOYMENT.md` | the live site |

## Interpretation

- The final paper mentions the roles student and staff; the midterm adds admin. An admin has all staff rights and manages roles.
- `/staff` is for "only the staff role". Admins are let in as well, as the midterm roles suggest.
- A reservation can hold 1 to 5 seats. The papers do not limit this.
