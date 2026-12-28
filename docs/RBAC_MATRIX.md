# Authentication and RBAC matrix

| Action | Visitor | Student | Staff | Admin |
|---|:-:|:-:|:-:|:-:|
| Browse, search and read events | yes | yes | yes | yes |
| Create, update, delete events | 401 | 403 | yes | yes |
| Create a reservation | 401 | yes | 403 | 403 |
| Read own reservations | 401 | yes | 403 | 403 |
| Cancel a reservation | 401 | own only | through status | through status |
| Read all reservations, or those of one event | 401 | 403 | yes | yes |
| Change reservation status | 401 | 403 | yes | yes |
| List accounts and change roles | 401 | 403 | 403 | yes, not their own |
| Page `/dashboard` | to `/login` | yes | to `/staff` | to `/staff` |
| Page `/staff` | to `/login` | to `/dashboard` | yes | yes |
| Live seat counts | yes | yes | yes | yes |
| Live reservation updates | no | own only | all | all |

## Three independent checks

1. **Middleware** (`apps/web/src/middleware.ts`) redirects page requests.
2. **Next.js server** checks the role again in `app/staff/page.tsx` and in `app/api/staff/[...path]/route.ts`.
3. **API** (`apps/api/src/middleware/auth.ts`) decides. It reads the role from the database on each request, so a demotion applies to tokens already issued. Ownership is checked in `services/reservations.ts`.

## Credentials

- Passwords: bcrypt, cost 12. Unknown users take as long as wrong passwords and get the same message.
- Access token: HS256 JWT, 8 hours, holds only the user ID. It is stored in NextAuth's encrypted HTTP-only cookie and never sent to page scripts.
- Socket ticket: separate audience, 60 seconds. It is refused as an access token.
