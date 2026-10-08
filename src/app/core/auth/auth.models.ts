import { PermissionKey } from './permissions.catalog';

export interface AuthUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  status: string;
  emailVerified: boolean;
  locale: string | null;
  roles: string[];
  permissions: PermissionKey[];
}

export interface MessageResponse {
  message: string;
}
