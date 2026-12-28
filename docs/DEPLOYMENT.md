# Deployment

Everything runs on Vercel, as two projects from the same repository. PostgreSQL (Neon) and Redis (Upstash) are added from Vercel's Storage tab. Deploy the API first, because the website needs its address.

Vercel adds a suffix when a name is taken, so always copy the address from your own project's **Domains**. A guessed address may be a stranger's site.

## 1. API project

1. **Add New > Project**, import the repository, name it for example `campus-booking-api`, and set **Root Directory** to `apps/api`. `apps/api/vercel.json` sets the rest.
2. Add these under **Environment Variables**:

| Name | Value |
|---|---|
| `JWT_SECRET` | output of the command below |
| `ADMIN_USERNAME` | `admin1` |
| `ADMIN_PASSWORD` | a password of your choice |

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

3. Deploy. **This first build fails, because there is no database yet.** That is expected.
4. In the project open **Storage** and create, on their free plans, a **Neon** (Postgres) and an **Upstash for Redis** database. Connect both to this project.
5. Under **Settings > Environment Variables** check that `DATABASE_URL` and `REDIS_URL` now exist. If Redis was added under another name such as `KV_URL`, add `REDIS_URL` with that same `rediss://` value.
6. **Deployments > … > Redeploy**. The build creates the tables, the test accounts and 12 events.
7. Open `https://<api-project>.vercel.app/api/health`. It must say `"status":"healthy"`.

## 2. Website project

1. **Add New > Project**, import the same repository again and set **Root Directory** to `apps/web`.
2. Add these under **Environment Variables**:

| Name | Value |
|---|---|
| `API_BASE_URL` | `https://<api-project>.vercel.app`, without a final `/` |
| `NEXT_PUBLIC_API_BASE_URL` | the same address; the browser opens its live connection there |
| `NEXTAUTH_URL` | `https://<web-project>.vercel.app` |
| `NEXTAUTH_SECRET` | a new output of the command above |

3. Deploy. If Vercel assigns another address than you entered, correct `NEXTAUTH_URL` and redeploy. `NEXT_PUBLIC_*` values are also fixed at build time.

## 3. Check the live site

- [ ] Home page shows the footer with name and registration number
- [ ] `/resources` lists events; search works
- [ ] `student1` can sign in, reserve and cancel
- [ ] `staff1` can confirm that reservation, and the student sees it without reloading
- [ ] `https://<web-project>.vercel.app/api/health` answers 200

Use the main `.vercel.app` address of each project. The longer address of a single deployment may ask visitors to sign in to Vercel.

## How the API fits Vercel

- `npm run vercel-build` bundles the API with the shared package into `dist/vercel/index.js`, applies migrations and runs the seed, which only adds what is missing. Migrations use `DATABASE_URL_UNPOOLED` when Neon provides it.
- That file exports one HTTP server for REST and WebSocket. `src/server.ts` starts the same server locally.
- Vercel may run several copies. Live updates pass between them through the Socket.IO Redis adapter, and the login limit is counted in Redis.
- A WebSocket closes when the function reaches its time limit. The browser reconnects and reloads its data.

## Limits

- After a quiet period the first request is slower while the function and database start. Open the site shortly before a demonstration.
- Seeded events are dated 6 to 38 days after the first deployment. Add new ones in the staff console later.
