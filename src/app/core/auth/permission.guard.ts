import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { PermissionKey } from './permissions.catalog';
import { AuthService } from './auth.service';
import { AuthStore } from './auth.store';

/**
 * Requires route.data.permissions. Missing permissions → /app/forbidden.
 * Waits for session bootstrap on the browser so a cold load never races
 * an empty permission set.
 */
export const permissionGuard: CanActivateFn = (route) => {
  const store = inject(AuthStore);
  const auth = inject(AuthService);
  const router = inject(Router);
  const platformId = inject(PLATFORM_ID);
  const required = route.data['permissions'] as PermissionKey[] | undefined;

  if (!required?.length) {
    return true;
  }

  const decide = () =>
    store.hasPermission(required)
      ? true
      : router.createUrlTree(['/app/forbidden']);

  if (store.bootstrapped() || store.isAuthenticated()) {
    return decide();
  }

  if (!isPlatformBrowser(platformId)) {
    return true;
  }

  return auth.initializeSession().pipe(map(() => decide()));
};
