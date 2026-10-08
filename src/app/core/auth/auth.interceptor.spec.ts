import {
  HttpErrorResponse,
  HttpHandlerFn,
  HttpRequest,
  HttpResponse,
  HttpStatusCode,
} from '@angular/common/http';
import { Router } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';
import { API_URL } from '../api/api.config';
import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';

/**
 * The interceptor is the client half of the cookie-auth scheme: it marks every
 * request as credentialed and turns a single 401 into a refresh-and-retry. Both
 * halves fail quietly when wrong — a missing `withCredentials` logs everyone out
 * on the first navigation, and a retry that does not mark itself loops until the
 * refresh endpoint rate-limits the user. Neither shows up in a type check, and
 * nothing covered them before.
 */
describe('authInterceptor', () => {
  const API = 'http://api.test';

  let refreshCalls: number;
  let clearSessionCalls: number;
  let navigated: string[];
  let refreshResult: () => Observable<unknown>;

  /** Runs the interceptor with a stubbed downstream handler. */
  function run(req: HttpRequest<unknown>, handler: HttpHandlerFn): Observable<unknown> {
    return TestBed.runInInjectionContext(() =>
      authInterceptor(req, handler),
    ) as Observable<unknown>;
  }

  beforeEach(() => {
    refreshCalls = 0;
    clearSessionCalls = 0;
    navigated = [];
    refreshResult = () => of({ id: 'u1' });

    TestBed.configureTestingModule({
      providers: [
        { provide: API_URL, useValue: API },
        {
          provide: AuthService,
          useValue: {
            refresh: () => {
              refreshCalls += 1;
              return refreshResult();
            },
            clearSession: () => {
              clearSessionCalls += 1;
            },
          },
        },
        {
          provide: Router,
          useValue: {
            url: '/app/dashboard',
            navigateByUrl: (url: string) => {
              navigated.push(url);
              return Promise.resolve(true);
            },
          },
        },
      ],
    });
  });

  it('sends credentials, so the auth cookies are attached', async () => {
    let seen: HttpRequest<unknown> | null = null;
    const handler: HttpHandlerFn = (r) => {
      seen = r;
      return of(new HttpResponse({ status: 200, body: { ok: true } }));
    };

    await firstValue(run(new HttpRequest('GET', `${API}/users`), handler));

    // Cookies are httpOnly, so the client cannot attach them itself; without
    // this flag the browser omits them cross-origin and every request is 401.
    expect(seen!.withCredentials).toBe(true);
  });

  it('refreshes once and retries after a 401', async () => {
    let attempts = 0;
    const handler: HttpHandlerFn = (r) => {
      attempts += 1;
      if (attempts === 1) {
        return throwError(() => new HttpErrorResponse({ status: HttpStatusCode.Unauthorized }));
      }
      // The retry must carry the marker, or a second 401 would refresh again.
      expect(r.headers.has('X-Auth-Retry')).toBe(true);
      return of(new HttpResponse({ status: 200, body: { ok: true } }));
    };

    const result = await firstValue(run(new HttpRequest('GET', `${API}/users`), handler));

    expect(refreshCalls).toBe(1);
    expect(attempts).toBe(2);
    expect((result as HttpResponse<{ ok: boolean }>).body).toEqual({ ok: true });
  });

  it('does not retry a request that was already retried', async () => {
    const handler: HttpHandlerFn = () =>
      throwError(() => new HttpErrorResponse({ status: HttpStatusCode.Unauthorized }));

    const req = new HttpRequest('GET', `${API}/users`, {
      headers: new HttpRequest('GET', '/').headers.set('X-Auth-Retry', '1'),
    });

    await expectRejection(run(req, handler));

    // The guard against an endless refresh loop.
    expect(refreshCalls).toBe(0);
  });

  it('clears the session and redirects when the refresh itself fails', async () => {
    refreshResult = () =>
      throwError(() => new HttpErrorResponse({ status: HttpStatusCode.Unauthorized }));
    const handler: HttpHandlerFn = () =>
      throwError(() => new HttpErrorResponse({ status: HttpStatusCode.Unauthorized }));

    await expectRejection(run(new HttpRequest('GET', `${API}/users`), handler));

    expect(clearSessionCalls).toBe(1);
    expect(navigated).toEqual(['/login']);
  });

  it('never tries to refresh the login request itself', async () => {
    const handler: HttpHandlerFn = () =>
      throwError(() => new HttpErrorResponse({ status: HttpStatusCode.Unauthorized }));

    await expectRejection(run(new HttpRequest('POST', `${API}/auth/login`, {}), handler));

    // A failed sign-in is a wrong password, not an expired session. Refreshing
    // would turn one 401 into two requests and could rate-limit the user out of
    // their own login page.
    expect(refreshCalls).toBe(0);
    expect(navigated).toEqual([]);
  });

  it('does not refresh on a non-401 error', async () => {
    const handler: HttpHandlerFn = () =>
      throwError(() => new HttpErrorResponse({ status: HttpStatusCode.Forbidden }));

    await expectRejection(run(new HttpRequest('GET', `${API}/users`), handler));

    expect(refreshCalls).toBe(0);
  });
});

/**
 * Resolves with the observable's first emission.
 *
 * `firstValueFrom` rather than a hand-rolled subscribe: these sources emit
 * synchronously, so `next` fires *during* the `subscribe()` call — before a
 * `const sub = source.subscribe(...)` binding exists. Referring to `sub` from
 * inside the handler therefore threw `Cannot access 'sub' before
 * initialization`. Every assertion still passed, because the throw happened
 * after `resolve`, but it surfaced as an unhandled exception that failed CI
 * with "40 passed, 2 errors".
 */
function firstValue(source: Observable<unknown>): Promise<unknown> {
  return firstValueFrom(source);
}

/** Resolves once the observable errors; rejects if it unexpectedly succeeds. */
function expectRejection(source: Observable<unknown>): Promise<void> {
  return new Promise((resolve, reject) => {
    source.subscribe({
      next: () => reject(new Error('expected the request to fail')),
      error: () => resolve(),
    });
  });
}
