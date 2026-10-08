import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * Auth/token routes are client-only to avoid SSR guest HTML flash for
 * already-authenticated users and accidental token double-submit.
 */
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Server },
  { path: 'login', renderMode: RenderMode.Client },
  { path: 'register', renderMode: RenderMode.Client },
  { path: 'forgot-password', renderMode: RenderMode.Client },
  { path: 'reset-password', renderMode: RenderMode.Client },
  { path: 'verify-email', renderMode: RenderMode.Client },
  { path: 'confirm-deletion', renderMode: RenderMode.Client },
  { path: 'cancel-deletion', renderMode: RenderMode.Client },
  { path: 'legal/privacy', renderMode: RenderMode.Server },
  // Client-only: authGuard returns true on SSR only when AUTH_GUARD_SSR_ALLOW is set;
  // server-rendering /app/** would expose the shell without a verified session.
  { path: 'app/**', renderMode: RenderMode.Client },
  // Client-only for the same reason as `app/**`, and more so: rootGuard denies
  // on the server, so any server-rendered platform HTML would be a redirect
  // the browser then has to undo.
  { path: 'platform/**', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Server },
];
