import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  UrlTree,
} from '@angular/router';
import { firstValueFrom, of } from 'rxjs';
import { AuthService } from './auth.service';
import { AuthStore } from './auth.store';
import { AuthUser } from './auth.models';
import { authGuard } from './auth.guard';
import { permissionGuard } from './permission.guard';
import { rootGuard } from './root.guard';
import { PERMISSIONS, ROOT_ROLE } from './permissions.catalog';

function user(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    id: 'u1',
    email: 'someone@example.com',
    firstName: null,
    lastName: null,
    status: 'ACTIVE',
    emailVerified: true,
    locale: 'en',
    roles: [],
    permissions: [],
    ...overrides,
  };
}

function data(permissions?: string[]): ActivatedRouteSnapshot {
  return { data: permissions ? { permissions } : {} } as ActivatedRouteSnapshot;
}

function pathOf(result: unknown): string {
  const router = TestBed.inject(Router);
  expect(result).toBeInstanceOf(UrlTree);
  return router.serializeUrl(result as UrlTree);
}

describe('permissionGuard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: PLATFORM_ID, useValue: 'browser' },
        {
          provide: AuthService,
          useValue: { initializeSession: () => of(null) },
        },
      ],
    });
  });

  it('allows a route that declares no permissions', () => {
    const result = TestBed.runInInjectionContext(() => permissionGuard(data(), {} as never));
    expect(result).toBe(true);
  });

  it('sends a tenant without the permission to /app/forbidden', () => {
    const store = TestBed.inject(AuthStore);
    store.setUser(user());
    const result = TestBed.runInInjectionContext(() =>
      permissionGuard(data([PERMISSIONS.USERS_READ]), {} as never),
    );
    expect(pathOf(result)).toBe('/app/forbidden');
  });

  it('allows the tenant who holds the permission', () => {
    const store = TestBed.inject(AuthStore);
    store.setUser(user({ permissions: [PERMISSIONS.USERS_READ] }));
    const result = TestBed.runInInjectionContext(() =>
      permissionGuard(data([PERMISSIONS.USERS_READ]), {} as never),
    );
    expect(result).toBe(true);
  });

  it('does not decide from an empty store before the browser session loads', async () => {
    let sawInitialize = false;
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: PLATFORM_ID, useValue: 'browser' },
        {
          provide: AuthService,
          useValue: {
            initializeSession: () => {
              sawInitialize = true;
              const store = TestBed.inject(AuthStore);
              store.setUser(user({ permissions: [PERMISSIONS.AUDIT_READ] }));
              return of(store.user());
            },
          },
        },
      ],
    });

    const result = await firstValueFrom(
      TestBed.runInInjectionContext(() =>
        permissionGuard(data([PERMISSIONS.AUDIT_READ]), {} as never),
      ) as ReturnType<typeof of>,
    );
    expect(sawInitialize).toBe(true);
    expect(result).toBe(true);
  });
});

describe('rootGuard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: PLATFORM_ID, useValue: 'browser' },
        {
          provide: AuthService,
          useValue: { initializeSession: () => of(null) },
        },
      ],
    });
  });

  it('sends an anonymous visitor to login', () => {
    TestBed.inject(AuthStore).markBootstrapped();
    const result = TestBed.runInInjectionContext(() => rootGuard({} as never, {} as never));
    expect(pathOf(result)).toBe('/login');
  });

  it('sends a tenant user back to their dashboard', () => {
    TestBed.inject(AuthStore).setUser(user({ roles: ['OWNER'] }));
    const result = TestBed.runInInjectionContext(() => rootGuard({} as never, {} as never));
    expect(pathOf(result)).toBe('/app/dashboard');
  });

  it('lets ROOT through', () => {
    TestBed.inject(AuthStore).setUser(user({ roles: [ROOT_ROLE] }));
    const result = TestBed.runInInjectionContext(() => rootGuard({} as never, {} as never));
    expect(result).toBe(true);
  });

  it('denies on the server, where the session is not hydrated', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: PLATFORM_ID, useValue: 'server' },
        {
          provide: AuthService,
          useValue: { initializeSession: () => of(null) },
        },
      ],
    });
    const result = TestBed.runInInjectionContext(() => rootGuard({} as never, {} as never));
    expect(result).toBe(false);
  });
});

describe('authGuard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: PLATFORM_ID, useValue: 'browser' },
        {
          provide: AuthService,
          useValue: { initializeSession: () => of(null) },
        },
      ],
    });
  });

  it('sends ROOT out of the tenant shell and into the platform', () => {
    TestBed.inject(AuthStore).setUser(user({ roles: [ROOT_ROLE] }));
    const result = TestBed.runInInjectionContext(() => authGuard({} as never, {} as never));
    expect(pathOf(result)).toBe('/platform/companies');
  });

  it('lets a tenant into the app shell', () => {
    TestBed.inject(AuthStore).setUser(user({ roles: ['OWNER'] }));
    const result = TestBed.runInInjectionContext(() => authGuard({} as never, {} as never));
    expect(result).toBe(true);
  });

  it('sends a finished anonymous session to login', () => {
    TestBed.inject(AuthStore).markBootstrapped();
    const result = TestBed.runInInjectionContext(() => authGuard({} as never, {} as never));
    expect(pathOf(result)).toBe('/login');
  });
});
