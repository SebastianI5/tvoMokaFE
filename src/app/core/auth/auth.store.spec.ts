import { AuthStore } from './auth.store';
import { AuthUser } from './auth.models';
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

describe('AuthStore', () => {
  let store: AuthStore;

  beforeEach(() => {
    store = new AuthStore();
  });

  it('reports no root before a session exists', () => {
    expect(store.isRoot()).toBe(false);
    expect(store.isAuthenticated()).toBe(false);
  });

  /**
   * `isRoot` decides where login lands and whether the tenant shell renders.
   * A ROOT that slipped through would see a sidebar of Users, Roles and
   * Settings describing the reserved platform company rather than any
   * customer — the confusing state these guards exist to prevent.
   */
  it('recognises the ROOT role', () => {
    store.setUser(user({ roles: [ROOT_ROLE] }));
    expect(store.isRoot()).toBe(true);
  });

  it('does not treat a tenant owner as root', () => {
    store.setUser(
      user({ roles: ['OWNER'], permissions: [PERMISSIONS.USERS_READ] }),
    );
    expect(store.isRoot()).toBe(false);
  });

  it('stops reporting root once the session is cleared', () => {
    store.setUser(user({ roles: [ROOT_ROLE] }));
    store.clear();
    expect(store.isRoot()).toBe(false);
  });

  it('checks permissions as a set, requiring all of them', () => {
    store.setUser(
      user({ permissions: [PERMISSIONS.USERS_READ, PERMISSIONS.AUDIT_READ] }),
    );
    expect(store.hasPermission(PERMISSIONS.USERS_READ)).toBe(true);
    expect(
      store.hasPermission([PERMISSIONS.USERS_READ, PERMISSIONS.AUDIT_READ]),
    ).toBe(true);
    expect(
      store.hasPermission([PERMISSIONS.USERS_READ, PERMISSIONS.USERS_DELETE]),
    ).toBe(false);
  });
});
