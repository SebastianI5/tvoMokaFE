import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../api/api.config';
import { PaginatedResult, TableQuery, toHttpParams } from '../table';

export type CompanyStatus = 'ACTIVE' | 'SUSPENDED' | 'PENDING_DELETION';

export interface CompanySummary {
  id: string;
  name: string;
  slug: string;
  status: CompanyStatus;
  userCount: number;
  createdAt: string;
}

export interface CompanyUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  status: string;
  createdAt: string;
  /** Present on the account-management endpoints, absent on company detail. */
  roles?: string[];
}

export interface CompanyDetail {
  id: string;
  name: string;
  slug: string;
  status: CompanyStatus;
  defaultLocale: string;
  createdAt: string;
  users: CompanyUser[];
}

export interface CreateCompanyUserPayload {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  roleCodes?: string[];
  activate?: boolean;
}

export interface CreateCompanyPayload {
  companyName: string;
  ownerEmail: string;
  ownerPassword: string;
  ownerFirstName?: string;
  ownerLastName?: string;
}

export interface PlatformAuditEntry {
  id: string;
  companyId: string | null;
  actorUserId: string | null;
  action: string;
  resourceType: string | null;
  resourceId: string | null;
  createdAt: string;
}

/**
 * Calls the platform area, kept separate from `AdminApiService`.
 *
 * Two services rather than one because these endpoints read across tenants:
 * keeping them apart means a cross-tenant call cannot be reached by accident
 * from a page that is meant to stay inside one company.
 */
@Injectable({ providedIn: 'root' })
export class PlatformApiService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);

  listCompanies(query: TableQuery): Observable<PaginatedResult<CompanySummary>> {
    return this.http.get<PaginatedResult<CompanySummary>>(
      `${this.apiUrl}/platform/companies`,
      { params: toHttpParams(query) },
    );
  }

  getCompany(id: string): Observable<CompanyDetail> {
    return this.http.get<CompanyDetail>(
      `${this.apiUrl}/platform/companies/${id}`,
    );
  }

  createCompany(payload: CreateCompanyPayload): Observable<CompanySummary> {
    return this.http.post<CompanySummary>(
      `${this.apiUrl}/platform/companies`,
      payload,
    );
  }

  setCompanyStatus(
    id: string,
    status: 'ACTIVE' | 'SUSPENDED',
  ): Observable<CompanySummary> {
    return this.http.patch<CompanySummary>(
      `${this.apiUrl}/platform/companies/${id}/status`,
      { status },
    );
  }

  listCompanyUsers(companyId: string): Observable<CompanyUser[]> {
    return this.http.get<CompanyUser[]>(
      `${this.apiUrl}/platform/companies/${companyId}/users`,
    );
  }

  createCompanyUser(
    companyId: string,
    payload: CreateCompanyUserPayload,
  ): Observable<CompanyUser> {
    return this.http.post<CompanyUser>(
      `${this.apiUrl}/platform/companies/${companyId}/users`,
      payload,
    );
  }

  setCompanyUserStatus(
    companyId: string,
    userId: string,
    status: 'ACTIVE' | 'DISABLED',
  ): Observable<CompanyUser> {
    return this.http.patch<CompanyUser>(
      `${this.apiUrl}/platform/companies/${companyId}/users/${userId}/status`,
      { status },
    );
  }

  setCompanyUserRoles(
    companyId: string,
    userId: string,
    roleCodes: string[],
  ): Observable<CompanyUser> {
    return this.http.put<CompanyUser>(
      `${this.apiUrl}/platform/companies/${companyId}/users/${userId}/roles`,
      { roleCodes },
    );
  }

  listAudit(
    query: TableQuery,
  ): Observable<PaginatedResult<PlatformAuditEntry>> {
    return this.http.get<PaginatedResult<PlatformAuditEntry>>(
      `${this.apiUrl}/platform/audit`,
      { params: toHttpParams(query) },
    );
  }
}
