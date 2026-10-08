import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from './auth.service';
import { AuthStore } from './auth.store';

/**
 * Restricts the platform area to ROOT.
 *
 * A signed-in tenant user is sent to their own dashboard rather than to
 * `/app/forbidden`: the backend answers 404 on these routes for the same
 * reason, and a "you are not allowed here" page would confirm the area
 * exists. Anyone not signed in goes to the login page as usual.
 */
export const rootGuard: CanActivateFn = () => {
  const store = inject(AuthStore);
  const auth = inject(AuthService);
  const router = inject(Router);
  const platformId = inject(PLATFORM_ID);

  const decide = () => {
    if (!store.isAuthenticated()) {
      return router.createUrlTree(['/login']);
    }
    return store.isRoot() ? true : router.createUrlTree(['/app/dashboard']);
  };

  if (store.bootstrapped() || store.isAuthenticated()) {
    return decide();
  }

  // On the server the session is not hydrated; `/platform/**` is client-only
  // (see app.routes.server.ts), so this branch never renders real content.
  if (!isPlatformBrowser(platformId)) {
    return false;
  }

  return auth.initializeSession().pipe(map(() => decide()));
};
