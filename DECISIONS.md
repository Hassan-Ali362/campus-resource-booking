# Rendering decisions

| Page | Strategy | Reason |
|---|---|---|
| `/` | SSG | The same for every visitor and changes only with a deployment, so it is built once and served from the CDN. |
| `/resources` | ISR, `revalidate = 60` | The most visited page, shared by everyone. A one-minute-old copy is fine because live seat counts correct it in the browser. |
| `/resources/[id]` | SSR, `force-dynamic` + `no-store` | A visitor decides here whether to book, so seats must be right in the first HTML. Unknown IDs must also give a real 404 status. |
| `/dashboard` | Client Component | Private, interactive and live. It uses TanStack Query with optimistic updates, and nothing in it can be shared or cached. |
| `/login` | SSG with a client form | The shell is identical for everyone; only the form needs JavaScript. |
| `/staff` | SSR | It reads the session cookie to verify the role on the server before anything is sent. The console inside is a Client Component. |
| 404 pages | SSG (`not-found.tsx`), SSR for unknown events | Static text; the event variant is produced by the dynamic detail route. |

## Where it is implemented

| Page | File | Setting |
|---|---|---|
| `/` | `apps/web/src/app/page.tsx` | `export const dynamic = 'force-static'` |
| `/resources` | `apps/web/src/app/resources/page.tsx`, `lib/server-api.ts` | `export const revalidate = 60` and `fetch(…, { next: { revalidate: 60 } })` |
| `/resources/[id]` | `apps/web/src/app/resources/[id]/page.tsx` | `export const dynamic = 'force-dynamic'` and `fetch(…, { cache: 'no-store' })` |
| `/dashboard` | `apps/web/src/app/dashboard/page.tsx` | `'use client'` |

## Proof

`evidence/rendering-build-output.txt` is the route table printed by `next build`. The response headers agree:

| Page | `Cache-Control` | `x-nextjs-cache` |
|---|---|---|
| `/` | `s-maxage=31536000` | `HIT` |
| `/resources` | `s-maxage=60, stale-while-revalidate=…` | `HIT` |
| `/resources/[id]` | `private, no-cache, no-store` | absent |

## Choices worth explaining

- **Search on an ISR page.** Reading `searchParams` in the page would make it dynamic. The page therefore renders page one, and a Client Component inside `<Suspense>` reads the URL. The Suspense fallback is the real event grid, so the cached HTML has content without JavaScript.
- **On-demand regeneration.** `lib/proxy.ts` calls `revalidatePath('/resources')` after every successful write, so 60 seconds is the upper limit and not the usual delay.
- **The root layout reads no cookies.** That would make every page dynamic. The header gets the session in the browser.
- **No `loading.tsx` above `/resources/[id]`.** It would start streaming with status 200 before `notFound()` could set 404.
- **The API may be down during a build.** The catalogue is then built empty and filled by the browser and the next regeneration. If the API fails later, Next.js keeps the last good page.
