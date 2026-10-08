import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from './auth.service';
import { AuthStore } from './auth.store';

/**
 * SSR passes authGuard without a hydrated session when true.
 * Safe only while `/app/**` stays `RenderMode.Client` in `app.routes.server.ts`
 * (enforced by `app.routes.server.spec.ts`). If app routes become server-rendered,
 * set this to `false` or deny in the non-browser branch below.
 */
export const AUTH_GUARD_SSR_ALLOW = true as const;

export const authGuard: CanActivateFn = () => {
  const store = inject(AuthStore);
  const auth = inject(AuthService);
  const router = inject(Router);
  const platformId = inject(PLATFORM_ID);

  /**
   * ROOT belongs to the reserved platform company, so the tenant shell would
   * render for it — a sidebar of Users, Roles and Settings that all describe
   * `__platform__` rather than any customer. Redirecting rather than
   * rendering keeps that confusing state unreachable, whether it is arrived
   * at by a stale session, a bookmark or a typed URL.
   */
  const resolve = () =>
    store.isRoot() ? router.createUrlTree(['/platform/companies']) : true;

  if (store.isAuthenticated()) {
    return resolve();
  }

  if (!isPlatformBrowser(platformId)) {
    return AUTH_GUARD_SSR_ALLOW
      ? true
      : router.createUrlTree(['/login']);
  }

  if (store.bootstrapped()) {
    return router.createUrlTree(['/login']);
  }

  return auth.initializeSession().pipe(
    map((user) => (user ? resolve() : router.createUrlTree(['/login']))),
  );
};

export const guestGuard: CanActivateFn = () => {
  const store = inject(AuthStore);
  const auth = inject(AuthService);
  const router = inject(Router);
  const platformId = inject(PLATFORM_ID);

  /** Where a signed-in user belongs, which is not the same place for ROOT. */
  const home = () =>
    store.isRoot()
      ? router.createUrlTree(['/platform/companies'])
      : router.createUrlTree(['/app/dashboard']);

  if (store.isAuthenticated()) {
    return home();
  }

  // SSR: render guest pages without claiming session is resolved
  if (!isPlatformBrowser(platformId)) {
    return true;
  }

  if (store.bootstrapped()) {
    return true;
  }

  return auth.initializeSession().pipe(
    map((user) => (user ? home() : true)),
  );
};
