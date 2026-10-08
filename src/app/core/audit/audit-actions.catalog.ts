/**
 * Mirror of the backend `audit/audit-actions.catalog.ts`.
 *
 * Kept in sync by hand, the same way `permissions.catalog.ts` is: the BE file
 * is the source of truth. The dropdown labels come from the API
 * (`GET /audit/actions`) so translations stay server-driven, while these
 * constants give the FE typed keys to work with.
 */
export const AUDIT_ACTIONS = {
  AUTH_REGISTER: 'auth.register',
  AUTH_LOGIN: 'auth.login',
  AUTH_LOGIN_FAILED: 'auth.login_failed',
  AUTH_VERIFY_EMAIL: 'auth.verify_email',
  AUTH_REFRESH_REUSE_DETECTED: 'auth.refresh_reuse_detected',
  AUTH_ACCOUNT_DELETION_SCHEDULED: 'auth.account_deletion_scheduled',
  AUTH_ACCOUNT_DELETION_CANCELLED: 'auth.account_deletion_cancelled',

  USERS_CREATED: 'users.created',
  USERS_ACTIVATED: 'users.activated',
  USERS_STATUS_UPDATED: 'users.status_updated',
  USERS_ROLES_ASSIGNED: 'users.roles_assigned',
  USERS_PURGED: 'users.purged',

  RBAC_ROLE_PERMISSIONS_UPDATED: 'rbac.role_permissions_updated',

  SETTINGS_UPDATED: 'settings.updated',
} as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[keyof typeof AUDIT_ACTIONS];

export const ALL_AUDIT_ACTIONS: AuditAction[] = Object.values(AUDIT_ACTIONS);

/** One entry of `GET /audit/actions`. */
export interface AuditActionOption {
  action: string;
  module: string;
  description: string;
}
