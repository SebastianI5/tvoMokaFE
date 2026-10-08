# tvoMokaFE architecture

Angular 22 standalone application with SSR for marketing surfaces and a client-rendered authenticated shell.

## Layers

- **`src/app/core`** — API config, auth (cookies + refresh interceptor), RBAC guards, menu client, theme preset, i18n loader.
- **`src/app/layouts`** — `PublicLayoutComponent` and `AppShellComponent` (sidebar + top bar + delete-account dialog).
- **`src/app/pages`** — Route-level features: public home/legal, auth flows, admin pages.
- **`src/app/shared`** — Presentational building blocks (e.g. auth card).

## Routing

| Area | Path prefix | Render mode | Guards |
|------|-------------|-------------|--------|
| Marketing | `/`, `/legal/**` | Server | — |
| Auth / token | `/login`, `/register`, `/forgot-password`, `/verify-email`, … | **Client** | `guestGuard` on login, register, forgot-password only |
| App | `/app/**` | Client | `authGuard`, `permissionGuard` on admin routes |

Auth/token routes are client-only to avoid SSR guest HTML flash for authenticated users and accidental one-time token double-submit. **`/reset-password` has no `guestGuard`** so users who are already logged in can complete email reset links without being redirected to the dashboard.

### SSR and `authGuard`

On the server, `authGuard` does not hydrate the cookie session. It allows navigation when `AUTH_GUARD_SSR_ALLOW` is `true` (see `core/auth/auth.guard.ts`). That is intentional **only** because `/app/**` is `RenderMode.Client` in `app.routes.server.ts` — the guard runs in the browser after client bootstrap. `app.routes.server.spec.ts` asserts every `app*` server route stays client-rendered; do not switch `/app/**` to Server without changing the guard to fail-closed (`createUrlTree(['/login'])` or `AUTH_GUARD_SSR_ALLOW = false`).

## HTTP & auth

- Browser `API_URL` comes from `/runtime-config.js` (`window.__TVO_API_URL__`). In production builds the app **fails loudly** if that script is missing.
- SSR Node server injects the same URL via `PUBLIC_API_URL` / `API_URL` env.
- `authInterceptor` sends `withCredentials: true`, retries once after `POST /auth/refresh` on 401, clears session and navigates to `/login` if refresh fails (except on one-shot token pages).
- Session cookies are **HttpOnly** on the API; CSRF for cookie-based auth relies on the backend setting **`SameSite=Lax`** (or stricter) on auth cookies. The FE does not send custom CSRF tokens for same-site API calls.

## SSR security headers

The Express SSR entry (`src/server.ts`) sets response headers on every request (no extra dependency):

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Cross-Origin-Opener-Policy: same-origin`

Content-Security-Policy is intentionally **not** enforced in SSR (PrimeNG and inline bootstrap would need a tailored policy). Add `Content-Security-Policy-Report-Only` at the edge if you want telemetry first.

`/runtime-config.js` keeps `Cache-Control: no-store` so API URL changes are picked up without a full redeploy of hashed assets.
- Root `App` bootstraps the session **only in the browser** and **skips** `/verify-email`, `/reset-password`, `/confirm-deletion`, `/cancel-deletion`. Authenticated users on `/` or guest auth routes are redirected to `/app/dashboard`.
- Missing route permissions → `/app/forbidden`.

## UI & i18n

- PrimeNG 22 with `TvoAuraPreset` (teal primary).
- Transloco scopes: `shell`, `auth`, `admin` under `src/assets/i18n/{scope}/{lang}.json`.
- Active locale follows `user.locale` after session load.

## Paginated lists

`core/table` holds the shared state for server-paginated lists; `p-table` runs
in `[lazy]` mode and delegates to it.

- `TableState<T>` owns the query, runs the fetch and exposes `rows`, `meta`,
  `loading` and `query` as signals. It debounces search (300ms), drops
  out-of-order responses, and calls `onQueryChange` so the page can mirror the
  query into the URL.
- `toHttpParams()` omits empty values: the API validates typed filters, so an
  empty string would 400.
- `fromUrlParams()` / `toUrlParams()` keep a filtered list shareable and
  reload-safe. Only non-default values reach the URL.
- Components bind `(onLazyLoad)="table.onLazyLoad($event)"` and call
  `table.destroy()` in `ngOnDestroy`.

Deliberately **not** a component wrapper around `p-table`: list pages differ too
much in columns and row actions, so only the logic worth sharing is shared.

Under server-side pagination a mutation cannot patch a row in place — a status
change can move the record out of the active filter and `total` would go stale.
Pages call `table.reload()` after mutations instead.

## OpenAPI

Run `npm run api:sync` to refresh `openapi/openapi.json`. Resolution order: live `/docs-json`, then `../tvoMokaBE/openapi/openapi.json`, then keep an existing FE copy. See `openapi/README.md`.

CI (`.github/workflows/ci.yml`) runs `npm ci`, syncs OpenAPI when the BE sibling path exists (otherwise `api:sync`), then `npm run build` and `npm test -- --watch=false`.
