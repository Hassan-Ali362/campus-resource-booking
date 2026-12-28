# Deployment

API, PostgreSQL and Redis on Render; web app on Vercel. Push the repository to GitHub first. Deploy the API first, because the web app needs its URL.

## 1. API on Render

1. In Render choose **New > Blueprint** and select the repository. `render.yaml` creates the service, database and cache, and generates `JWT_SECRET` and `ADMIN_PASSWORD`.
2. Enter any placeholder for `CORS_ORIGINS`, for example `https://example.com`. Step 3 sets the real one.
3. Wait for the deployment, then open `https://<api>.onrender.com/api/health`.

The start command applies migrations and runs the seed, which only adds what is missing.

## 2. Web app on Vercel

1. **Add New > Project**, import the repository and set **Root Directory** to `apps/web`.
2. Add these under **Environment Variables**:

| Name | Value |
|---|---|
| `API_BASE_URL` | `https://<api>.onrender.com` |
| `NEXT_PUBLIC_API_BASE_URL` | the same URL; used by the browser for the socket |
| `NEXTAUTH_URL` | `https://<project>.vercel.app` |
| `NEXTAUTH_SECRET` | output of `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |

3. Deploy. `NEXT_PUBLIC_*` values are fixed at build time, so redeploy after changing one.

## 3. Connect them

Set `CORS_ORIGINS` on Render to `https://<project>.vercel.app`. Without it the live updates are blocked by the browser.

## 4. Check the live site

- [ ] Home page shows the footer with name and registration number
- [ ] `/resources` lists events; search works
- [ ] `student1` can sign in, reserve and cancel
- [ ] `staff1` can confirm that reservation, and the student sees it without reloading
- [ ] `https://<project>.vercel.app/api/health` answers 200

## Limits of the free plans

- Render stops a free service after 15 minutes without traffic, and the next request can take about a minute. `/api/health` on Vercel then reports 503 until the API is awake. Open the API's health URL shortly before a demonstration.
- Render deletes free PostgreSQL databases after a limited time. Check the date in its dashboard.
- Seeded events are dated 6 to 38 days after the first deployment. Add new ones in the staff console later.
