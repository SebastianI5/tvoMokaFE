import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { API_URL } from '../api/api.config';
import { AuthService } from './auth.service';

const RETRY_HEADER = 'X-Auth-Retry';

const NO_REFRESH_SUFFIXES = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-email',
  '/auth/resend-verification',
  '/auth/confirm-delete',
  '/auth/cancel-deletion',
  '/auth/delete-account',
];

const TOKEN_PAGE_PATHS = [
  '/verify-email',
  '/confirm-deletion',
  '/cancel-deletion',
  '/reset-password',
];

function shouldSkipRefresh(apiUrl: string, requestUrl: string): boolean {
  return NO_REFRESH_SUFFIXES.some((suffix) => requestUrl.startsWith(`${apiUrl}${suffix}`));
}

function isTokenPage(pathname: string): boolean {
  return TOKEN_PAGE_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const apiUrl = inject(API_URL);
  const auth = inject(AuthService);
  const router = inject(Router);

  const authedReq = req.clone({ withCredentials: true });

  if (shouldSkipRefresh(apiUrl, authedReq.url)) {
    return next(authedReq);
  }

  return next(authedReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || authedReq.headers.has(RETRY_HEADER)) {
        return throwError(() => error);
      }

      return auth.refresh().pipe(
        switchMap(() =>
          next(authedReq.clone({ setHeaders: { [RETRY_HEADER]: '1' } })),
        ),
        catchError((refreshError) => {
          auth.clearSession();
          const path =
            typeof window !== 'undefined'
              ? window.location.pathname
              : router.url.split('?')[0];
          if (!isTokenPage(path)) {
            void router.navigateByUrl('/login');
          }
          return throwError(() => refreshError);
        }),
      );
    }),
  );
};
