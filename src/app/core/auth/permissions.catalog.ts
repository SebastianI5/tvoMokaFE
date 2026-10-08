export const PERMISSIONS = {
  USERS_READ: 'users:read',
  USERS_WRITE: 'users:write',
  USERS_DELETE: 'users:delete',
  ROLES_MANAGE: 'roles:manage',
  MENU_MANAGE: 'menu:manage',
  MENU_READ: 'menu:read',
  SETTINGS_READ: 'settings:read',
  SETTINGS_WRITE: 'settings:write',
  AUDIT_READ: 'audit:read',
} as const;

/**
 * Platform capabilities, held only by ROOT.
 *
 * The backend filters these out of `GET /rbac/permissions`, so a tenant
 * administrator never sees them. They are declared here because the platform
 * area's guards and templates need the keys.
 */
export const PLATFORM_PERMISSIONS = {
  PLATFORM_COMPANIES_READ: 'platform:companies:read',
  PLATFORM_COMPANIES_WRITE: 'platform:companies:write',
  PLATFORM_COMPANIES_SUSPEND: 'platform:companies:suspend',
  PLATFORM_AUDIT_READ: 'platform:audit:read',
} as const;

/** The system role that owns the platform area. */
export const ROOT_ROLE = 'ROOT';

export type TenantPermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
export type PlatformPermissionKey =
  (typeof PLATFORM_PERMISSIONS)[keyof typeof PLATFORM_PERMISSIONS];
export type PermissionKey = TenantPermissionKey | PlatformPermissionKey;
