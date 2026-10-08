# tvoMokaFE

Angular 22 standalone CRM shell for the tvoMOKA boilerplate: SSR marketing pages, cookie-auth app shell, RBAC-gated admin screens, Transloco (en/it), PrimeNG 22.

## Prerequisites

- Node.js 22+
- Running API (`tvoMokaBE`) — default `http://localhost:3000`
- Optional: `tvoMokaSETUP` for Postgres / Redis / Mailpit

## Local development

```bash
cp ../tvoMokaBE/.env.example ../tvoMokaBE/.env   # if not already
npm start                                        # http://localhost:4200
```

Dev API URL comes from `src/environments/environment.ts`. Production builds **require** `/runtime-config.js` (`window.__TVO_API_URL__`); the Docker image injects it via `PUBLIC_API_URL`.

## Scripts

| Command | Purpose |
|---------|---------|
| `npm start` | `ng serve` |
| `npm run build` | Production client + SSR bundle |
| `npm test` | Vitest unit tests |
| `npm run api:sync` | Refresh `openapi/openapi.json` from BE |
| `npm run serve:ssr` | Run SSR server from `dist/` |

## Auth & routing notes

- Cookies only (`withCredentials`); refresh interceptor retries once on 401.
- Token pages (`/verify-email`, `/reset-password`, `/confirm-deletion`, `/cancel-deletion`) skip session bootstrap and do **not** redirect to `/login` on refresh failure.
- Admin routes use `permissionGuard` → `/app/forbidden` when missing permissions.
- Permission keys mirror `tvoMokaBE/src/rbac/permissions.catalog.ts`.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for SSR split, guards, and HTTP details.
