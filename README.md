# tvoMokaFE

Angular 22 frontend of **[tvoMOKA](https://github.com/SebastianI5/tvoMokaSETUP)**, a multi-tenant B2B SaaS foundation.

## What's inside

- Server-side rendering for marketing pages, client-side tenant app
- Cookie-only auth with a refresh interceptor and token pages that skip session bootstrap
- Permission guards that mirror the API permission catalog
- A separate ROOT platform console
- Transloco (en/it), PrimeNG 22, Vitest
- API types synced from the committed OpenAPI contract

## Setup

Clone this next to `tvoMokaBE` and `tvoMokaSETUP`. Day-0 setup: [tvoMokaSETUP](https://github.com/SebastianI5/tvoMokaSETUP/blob/main/README.md). Production: [deploy/README.md](https://github.com/SebastianI5/tvoMokaSETUP/blob/main/deploy/README.md).

`openapi/openapi.json` is committed. `npm run api:sync` refreshes it from a running API or from the sibling backend, and exits 1 if neither exists and the file is missing.

Do not commit a PrimeNG license. Leave `environment.ts` empty. For a local key, set `window.__TVO_PRIMENG_LICENSE__` in `public/runtime-config.js` and keep that line uncommitted (`npm run secrets:check` fails on a JWT in that file). In Docker, set `PRIMENG_LICENSE`; the server writes it into `/runtime-config.js`.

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
