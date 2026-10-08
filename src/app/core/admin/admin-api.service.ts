import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../api/api.config';
import { AuthUser } from '../auth/auth.models';
import { AuditActionOption } from '../audit/audit-actions.catalog';
import { PaginatedResult, TableQuery, toHttpParams } from '../table';

export interface RoleDto {
  id: string;
  code: string;
  name: string;
  isSystem: boolean;
  rolePermissions?: Array<{ permission: { key: string } }>;
}

export interface PermissionDto {
  id: string;
  key: string;
  module: string;
  description: string;
}

export interface CreateUserPayload {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  roleCodes?: string[];
  activate?: boolean;
}

export interface WorkspaceSettings {
  name: string;
  defaultLocale: string;
}

export interface OrgSettings {
  id: string;
  name: string;
  defaultLocale: string;
  branding: Record<string, unknown>;
  featureFlags: Record<string, unknown>;
}

export interface AuditEntry {
  id: string;
  actorUserId: string | null;
  action: string;
  resourceType: string | null;
  resourceId: string | null;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  listUsers(query: TableQuery): Observable<PaginatedResult<AuthUser>> {
    return this.http.get<PaginatedResult<AuthUser>>(`${this.apiUrl}/users`, {
      params: toHttpParams(query),
    });
  }

  createUser(payload: CreateUserPayload): Observable<AuthUser> {
    return this.http.post<AuthUser>(`${this.apiUrl}/users`, payload);
  }

  activateUser(userId: string): Observable<AuthUser> {
    return this.http.post<AuthUser>(`${this.apiUrl}/users/${userId}/activate`, {});
  }

  setUserStatus(userId: string, status: 'ACTIVE' | 'DISABLED'): Observable<AuthUser> {
    return this.http.patch<AuthUser>(`${this.apiUrl}/users/${userId}/status`, {
      status,
    });
  }

  assignRoles(userId: string, roleCodes: string[]): Observable<AuthUser> {
    return this.http.put<AuthUser>(`${this.apiUrl}/users/${userId}/roles`, {
      roleCodes,
    });
  }

  listRoles(): Observable<RoleDto[]> {
    return this.http.get<RoleDto[]>(`${this.apiUrl}/rbac/roles`);
  }

  listPermissions(): Observable<PermissionDto[]> {
    return this.http.get<PermissionDto[]>(`${this.apiUrl}/rbac/permissions`);
  }

  setRolePermissions(roleId: string, permissionKeys: string[]): Observable<RoleDto> {
    return this.http.put<RoleDto>(`${this.apiUrl}/rbac/roles/${roleId}/permissions`, {
      permissionKeys,
    });
  }

  getWorkspace(): Observable<WorkspaceSettings> {
    return this.http.get<WorkspaceSettings>(`${this.apiUrl}/settings/workspace`);
  }

  getSettings(): Observable<OrgSettings> {
    return this.http.get<OrgSettings>(`${this.apiUrl}/settings`);
  }

  updateSettings(payload: Partial<OrgSettings>): Observable<OrgSettings> {
    return this.http.patch<OrgSettings>(`${this.apiUrl}/settings`, payload);
  }

  listAudit(query: TableQuery): Observable<PaginatedResult<AuditEntry>> {
    return this.http.get<PaginatedResult<AuditEntry>>(`${this.apiUrl}/audit`, {
      params: toHttpParams(query),
    });
  }

  listAuditActions(): Observable<AuditActionOption[]> {
    return this.http.get<AuditActionOption[]>(`${this.apiUrl}/audit/actions`);
  }
}
