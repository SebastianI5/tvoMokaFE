import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  Observable,
  catchError,
  finalize,
  map,
  of,
  shareReplay,
  switchMap,
  tap,
} from 'rxjs';
import { TranslocoService } from '@jsverse/transloco';
import { API_URL } from '../api/api.config';
import { MenuService } from '../menu/menu.service';
import { AuthStore } from './auth.store';
import { AuthUser, MessageResponse } from './auth.models';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
}

export interface ConfirmDeletionResponse extends MessageResponse {
  purgeAt?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);
  private readonly store = inject(AuthStore);
  private readonly menuService = inject(MenuService);
  private readonly transloco = inject(TranslocoService);

  private refreshInFlight: Observable<AuthUser> | null = null;
  private sessionInFlight: Observable<AuthUser | null> | null = null;

  initializeSession(): Observable<AuthUser | null> {
    if (!this.sessionInFlight) {
      this.sessionInFlight = this.me().pipe(
        tap((user) => this.applyLocale(user)),
        switchMap((user) =>
          this.menuService.getMyMenu(true).pipe(
            map(() => user),
            catchError(() => of(user)),
          ),
        ),
        catchError(() => {
          this.menuService.clear();
          return of(null);
        }),
        finalize(() => {
          this.store.markBootstrapped();
          this.sessionInFlight = null;
        }),
        shareReplay(1),
      );
    }
    return this.sessionInFlight;
  }

  login(payload: LoginPayload): Observable<AuthUser> {
    return this.http
      .post<AuthUser>(`${this.apiUrl}/auth/login`, payload, { withCredentials: true })
      .pipe(
        tap((user) => {
          this.store.setUser(user);
          this.applyLocale(user);
        }),
        switchMap((user) =>
          this.menuService.getMyMenu(true).pipe(
            map(() => user),
            catchError(() => of(user)),
          ),
        ),
      );
  }

  register(payload: RegisterPayload): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${this.apiUrl}/auth/register`, payload, {
      withCredentials: true,
    });
  }

  logout(): Observable<MessageResponse> {
    return this.http
      .post<MessageResponse>(`${this.apiUrl}/auth/logout`, {}, { withCredentials: true })
      .pipe(
        tap(() => {
          this.store.clear();
          this.menuService.clear();
        }),
        catchError(() => {
          this.store.clear();
          this.menuService.clear();
          return of({ message: 'Logged out' });
        }),
      );
  }

  me(): Observable<AuthUser> {
    return this.http
      .get<AuthUser>(`${this.apiUrl}/auth/me`, { withCredentials: true })
      .pipe(
        tap((user) => {
          this.store.setUser(user);
          this.applyLocale(user);
        }),
      );
  }

  updateProfile(payload: {
    firstName?: string;
    lastName?: string;
    locale?: string;
  }): Observable<AuthUser> {
    return this.http
      .patch<AuthUser>(`${this.apiUrl}/users/me`, payload, {
        withCredentials: true,
      })
      .pipe(
        tap((user) => {
          this.store.setUser(user);
          this.applyLocale(user);
        }),
      );
  }

  refresh(): Observable<AuthUser> {
    if (!this.refreshInFlight) {
      this.refreshInFlight = this.http
        .post<AuthUser>(`${this.apiUrl}/auth/refresh`, {}, { withCredentials: true })
        .pipe(
          tap((user) => {
            this.store.setUser(user);
            this.applyLocale(user);
          }),
          catchError((err) => {
            this.store.clear();
            this.menuService.clear();
            throw err;
          }),
          finalize(() => {
            this.refreshInFlight = null;
          }),
          shareReplay(1),
        );
    }
    return this.refreshInFlight;
  }

  changePassword(
    currentPassword: string,
    newPassword: string,
  ): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(
      `${this.apiUrl}/auth/change-password`,
      { currentPassword, newPassword },
      { withCredentials: true },
    );
  }

  forgotPassword(email: string): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(
      `${this.apiUrl}/auth/forgot-password`,
      { email },
      { withCredentials: true },
    );
  }

  resetPassword(token: string, password: string): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(
      `${this.apiUrl}/auth/reset-password`,
      { token, password },
      { withCredentials: true },
    );
  }

  verifyEmail(token: string): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(
      `${this.apiUrl}/auth/verify-email`,
      { token },
      { withCredentials: true },
    );
  }

  resendVerification(email: string): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(
      `${this.apiUrl}/auth/resend-verification`,
      { email },
      { withCredentials: true },
    );
  }

  requestAccountDeletion(): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(
      `${this.apiUrl}/auth/delete-account`,
      {},
      { withCredentials: true },
    );
  }

  confirmAccountDeletion(token: string): Observable<ConfirmDeletionResponse> {
    return this.http
      .post<ConfirmDeletionResponse>(
        `${this.apiUrl}/auth/confirm-delete`,
        { token },
        { withCredentials: true },
      )
      .pipe(
        tap(() => {
          this.store.clear();
          this.menuService.clear();
        }),
      );
  }

  cancelAccountDeletion(token: string): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(
      `${this.apiUrl}/auth/cancel-deletion`,
      { token },
      { withCredentials: true },
    );
  }

  clearSession(): void {
    this.store.clear();
    this.menuService.clear();
  }

  displayName(user: AuthUser | null): string {
    if (!user) return '';
    const name = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
    return name || user.email;
  }

  normalizeLocale(raw: string | null | undefined): 'en' | 'it' {
    const value = (raw ?? '').trim().toLowerCase();
    if (value === 'it' || value.startsWith('it-')) {
      return 'it';
    }
    if (value === 'en' || value.startsWith('en-')) {
      return 'en';
    }
    return 'en';
  }

  private applyLocale(user: AuthUser | null): void {
    if (!user) return;
    this.transloco.setActiveLang(this.normalizeLocale(user.locale));
  }
}
