# ADR 0001: Cookie-based session auth

## Status

Accepted

## Context

The CRM shell must work with SSR for public pages while keeping tokens out of `localStorage` and aligning with the NestJS backend (`access_token` / `refresh_token` HTTP-only cookies).

## Decision

- Browser HTTP calls use `withCredentials: true`.
- A functional `authInterceptor` refreshes the session once on 401 via `POST /auth/refresh`, then retries the original request.
- `AuthStore` holds the hydrated user (including permissions) for guards; the FE uses `permissionGuard` against that list, while NestJS enforces CASL on the API.
- SSR does not attempt cookie session hydration; the client bootstraps on first paint.

## Consequences

- Public routes can be prerendered without a logged-in user.
- `/app/**` is client-rendered so menu and permission-gated views always see a fresh session after bootstrap.
