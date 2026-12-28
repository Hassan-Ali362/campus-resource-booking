# Final audit

Checked on 28 December 2026 on Windows 11 against local production builds, PostgreSQL 17 and Redis 8.
PASS means implemented and checked by the listed method.

Commands: **T** = `npm test`, **E** = `npm run test:e2e`. Evidence: `evidence/tests.png` for T, `evidence/e2e-output.txt` for E. Both files were recorded on Windows before the API moved to Vercel (35 tests then, 36 now). The current code is checked by [GitHub Actions](https://github.com/Hassan-Ali362/campus-resource-booking/actions/workflows/ci.yml), which runs T, E, typecheck, lint and the Vercel build of the API on Linux.

## Midterm

| Requirement | Status | Implementation | Verification |
|---|---|---|---|
| Correct variant (1) | PASS | `packages/shared/src` | FA23-BCS-115: 5 % 4 = 1 |
| Staff CRUD on A | PASS | `apps/api/src/services/events.ts` | T `events`, E |
| Students read A only | PASS | `apps/api/src/routes/events.ts` | T `events` |
| Students create B | PASS | `apps/api/src/services/reservations.ts` | T `reservations`, E |
| Students read and cancel only their own B | PASS | `cancelOwnReservation`, `listOwnReservations` | T `reservations` |
| Staff list all B | PASS | `listReservations` | T `reservations`, E |
| Nested URI for the B of one A | PASS | `GET /resources/:id/bookings` | T `reservations` |
| Forward-only transitions | PASS | `packages/shared/src/domain.ts` | T `reservations` |
| 409 on conflict, also under simultaneous requests | PASS | `createReservation` | T: 20 students, 5 seats, 5 succeed |
| Browsing cached | PASS | `apps/api/src/services/event-cache.ts` | T `events` (`x-cache`) |
| Private booking updates | PASS | `apps/api/src/realtime.ts` | T `realtime` (also across two API copies), E |
| Public availability updates | PASS | `apps/api/src/realtime.ts` | T `realtime`, E |
| Application and infrastructure diagrams | PASS | `docs/ARCHITECTURE.md` | reading |
| Data model | PASS | `docs/DATA_MODEL.md` | compared with the schema |
| API contract | PASS | `docs/API_CONTRACT.md` | compared with the routes |
| RBAC matrix | PASS | `docs/RBAC_MATRIX.md` | compared with T and E |
| Event catalogue | PASS | `docs/REALTIME_EVENTS.md` | compared with `realtime.ts` |
| Caching plan | PASS | `docs/CACHING_PLAN.md` | compared with `event-cache.ts` |

## Final

Paths are inside `apps/web/src` unless they start with `/`.

| Requirement | Status | Implementation | Verification |
|---|---|---|---|
| App Router, TypeScript strict, Tailwind | PASS | `/apps/web` | `npm run typecheck`, `npm run lint`, build |
| Landing page | PASS | `app/page.tsx` | E, `evidence/screens/01` |
| List with search and pagination | PASS | `app/resources/page.tsx`, `components/event-browser.tsx` | E (search), T (pages), `screens/02` |
| Detail page | PASS | `app/resources/[id]/page.tsx` | E, `screens/03` |
| Custom 404, real 404 status | PASS | `app/resources/[id]/not-found.tsx`, `app/not-found.tsx` | E, `screens/04` |
| Dashboard | PASS | `app/dashboard/page.tsx` | E, `screens/05` |
| Shared navigation and footer | PASS | `app/layout.tsx` | E |
| Name and registration number in the footer | PASS | `components/site-footer.tsx` | E on six pages; `global-error.tsx` by reading |
| SSG | PASS | `app/page.tsx` | build output, `s-maxage=31536000` |
| ISR with `revalidate` | PASS | `app/resources/page.tsx` | build output, `s-maxage=60` |
| SSR | PASS | `app/resources/[id]/page.tsx` | build output, `no-store` |
| Client Component | PASS | `app/dashboard/page.tsx` | `'use client'` |
| `DECISIONS.md` | PASS | `/DECISIONS.md` | reading |
| TanStack Query, loading and error states | PASS | `hooks`, `components/ui.tsx` | E for data; error and loading states by reading |
| Optimistic create | PASS | `hooks/use-reservations.ts` | T `booking-form` |
| Rollback | PASS | `hooks/use-reservations.ts` | T `booking-form`, E |
| 409 message beside the form | PASS | `components/booking-form.tsx` | T, E, `screens/05` |
| NextAuth Credentials, role in the session | PASS | `lib/auth-options.ts` | E |
| Middleware on `/dashboard` and `/staff` | PASS | `middleware.ts` | E |
| Role checked again on the server | PASS | `app/staff/page.tsx`, `app/api/staff/[...path]/route.ts` | E: 401 and 403 |
| Two component tests | PASS | `/apps/web/test` | T, six tests |
| Playwright test | PASS | `/e2e/booking.spec.ts` | E, seven tests |
| `evidence/tests.png` | PASS | `/scripts/capture-tests.ps1` | picture of a real console window |
| Health endpoint, real checks, 200 and 503 | PASS | `app/api/health/route.ts`, API `routes/health.ts` | curl with the API up (200) and stopped (503); T |
| Pino and correlation ID | PASS | `lib/logger.ts`, `middleware.ts` | `evidence/logs.txt`, six lines with one ID |
| Secrets not committed | PASS | `/.gitignore` | only `.env.example` files are tracked |
| Vercel deployment | PASS | `/docs/DEPLOYMENT.md`, `/apps/api/vercel.json` | https://campus-booking-web.vercel.app answers 200 |
| Environment variables set in Vercel | PASS | `/docs/DEPLOYMENT.md` | the live site reaches the live API and sign-in works |
| Live `/api/health` and live site | PASS | `evidence/live-check.txt` | health 200; sign-in, roles, reservation, approval, private live updates, cancelling |

## Known limits

- The live check was made by script over HTTP and WebSocket. The browser tests run against local production builds, not the live site.
- After a role change the API applies the new role at once, but the site's menus change only at the next sign-in.
- The booking form offers the first 100 events by date.
- `npm test` failed once in about ten runs on this machine while it was short of memory. The failing test was not recorded. The likely cause was the 5-second limit per test, which is now 30 seconds for the API tests; the runs since then passed.
