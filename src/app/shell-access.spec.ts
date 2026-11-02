import { Route } from '@angular/router';
import { AppShellComponent } from './layouts/app-shell/app-shell.component';
import { PlatformShellComponent } from './layouts/platform-shell/platform-shell.component';
import { routes } from './app.routes';
import { authGuard, guestGuard } from './core/auth/auth.guard';
import { permissionGuard } from './core/auth/permission.guard';
import { rootGuard } from './core/auth/root.guard';
import { PERMISSIONS } from './core/auth/permissions.catalog';

function route(path: string, list: Route[] = routes): Route {
  const found = list.find((entry) => entry.path === path);
  if (!found) {
    throw new Error(`missing route ${path}`);
  }
  return found;
}

function child(parent: Route, path: string): Route {
  return route(path, parent.children ?? []);
}

describe('shell access', () => {
  const app = route('app');
  const platform = route('platform');
  const publicArea = route('');

  it('loads the tenant shell and the platform shell on different components', async () => {
    expect(await app.loadComponent!()).toBe(AppShellComponent);
    expect(await platform.loadComponent!()).toBe(PlatformShellComponent);
  });

  it('puts authGuard on the tenant area and rootGuard on the platform area', () => {
    expect(app.canActivate).toContain(authGuard);
    expect(platform.canActivate).toContain(rootGuard);
    expect(platform.canActivate).not.toContain(authGuard);
  });

  it('gates each admin page on its own permission', () => {
    const expected: Record<string, string> = {
      users: PERMISSIONS.USERS_READ,
      roles: PERMISSIONS.ROLES_MANAGE,
      settings: PERMISSIONS.SETTINGS_READ,
      audit: PERMISSIONS.AUDIT_READ,
    };

    for (const [path, permission] of Object.entries(expected)) {
      const page = child(app, path);
      expect(page.canActivate, path).toContain(permissionGuard);
      expect(page.data?.['permissions'], path).toEqual([permission]);
    }
  });

  it('leaves dashboard, profile and forbidden open to any signed-in tenant', () => {
    for (const path of ['dashboard', 'profile', 'forbidden']) {
      const page = child(app, path);
      expect(page.canActivate, path).toBeUndefined();
      expect(page.data?.['permissions'], path).toBeUndefined();
    }
  });

  it('does not hang tenant permission guards on the platform area', () => {
    expect(platform.canActivate).not.toContain(permissionGuard);
    for (const page of platform.children ?? []) {
      expect(page.canActivate, page.path).toBeUndefined();
      expect(page.data?.['permissions'], page.path).toBeUndefined();
    }
  });

  it('keeps guestGuard off the one-time token pages', () => {
    for (const path of ['login', 'register', 'forgot-password']) {
      expect(child(publicArea, path).canActivate, path).toContain(guestGuard);
    }
    for (const path of [
      'reset-password',
      'verify-email',
      'confirm-deletion',
      'cancel-deletion',
    ]) {
      const guards = child(publicArea, path).canActivate ?? [];
      expect(guards, path).not.toContain(guestGuard);
    }
  });

  it('redirects an unknown path to the public home', () => {
    const wildcard = route('**');
    expect(wildcard.redirectTo).toBe('');
  });
});
