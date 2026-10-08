import { Injectable, inject } from '@angular/core';
import { MessageService } from 'primeng/api';
import { TranslocoService } from '@jsverse/transloco';
import { translateInScope } from '../i18n/transloco-scope';

/** Shape of the API's `application/problem+json` error body. */
interface ProblemJson {
  title?: string;
  detail?: string;
  message?: string;
  status?: number;
}

interface HttpErrorLike {
  error?: ProblemJson | string | null;
  status?: number;
  message?: string;
}

export interface ToastOptions {
  /** Overrides the default lifetime for this message. */
  life?: number;
  /** Groups repeated messages; a new one with the same key replaces the old. */
  key?: string;
}

const SUCCESS_LIFE = 4000;
const ERROR_LIFE = 6000;
const INFO_LIFE = 5000;

/**
 * App-wide toasts.
 *
 * Errors are reported as title + detail: the title says which action failed
 * (translated, caller-supplied) and the detail carries the server's reason.
 * The API's own `title` is an HTTP constant (`BAD_REQUEST`) and is never shown.
 */
@Injectable({ providedIn: 'root' })
export class TvoToastService {
  private readonly messages = inject(MessageService);
  private readonly transloco = inject(TranslocoService);

  success(summary: string, detail?: string, options: ToastOptions = {}): void {
    this.messages.add({
      severity: 'success',
      summary,
      detail,
      life: options.life ?? SUCCESS_LIFE,
      key: options.key,
    });
  }

  info(summary: string, detail?: string, options: ToastOptions = {}): void {
    this.messages.add({
      severity: 'info',
      summary,
      detail,
      life: options.life ?? INFO_LIFE,
      key: options.key,
    });
  }

  warn(summary: string, detail?: string, options: ToastOptions = {}): void {
    this.messages.add({
      severity: 'warn',
      summary,
      detail,
      life: options.life ?? ERROR_LIFE,
      key: options.key,
    });
  }

  /**
   * Shows a failure as `summary` (what failed) plus `detail` (why).
   *
   * `detail` may be a raw HttpErrorResponse: the server reason is extracted
   * from it, falling back to `fallbackDetail` when the body carries none.
   */
  error(summary: string, detail?: unknown, fallbackDetail?: string): void {
    this.messages.add({
      severity: 'error',
      summary,
      detail: this.resolveDetail(detail, fallbackDetail),
      life: ERROR_LIFE,
      // Errors carry the reason the user needs to act on, so they stay until
      // dismissed rather than disappearing mid-read.
      sticky: false,
      closable: true,
    });
  }

  clear(key?: string): void {
    this.messages.clear(key);
  }

  /**
   * Pulls a human-readable reason out of an HTTP error.
   *
   * Server messages are shown as-is: `ProblemJsonFilter` already replaces
   * 5xx bodies with a generic string, so no stack or driver text leaks here.
   */
  private resolveDetail(source: unknown, fallback?: string): string | undefined {
    if (typeof source === 'string') {
      return source || fallback;
    }

    const body = (source as HttpErrorLike | undefined)?.error;

    if (typeof body === 'string' && body.trim()) {
      return body;
    }

    if (body && typeof body === 'object') {
      const problem = body as ProblemJson;
      const detail = problem.detail ?? problem.message;
      if (typeof detail === 'string' && detail.trim()) {
        return detail;
      }
    }

    if (source && typeof source === 'object') {
      const status = (source as HttpErrorLike).status;
      // A status of 0 means the request never reached the API.
      if (status === 0) {
        return this.translateShell('toast.networkError') ?? fallback ?? 'Network error';
      }
    }

    return fallback;
  }

  /** Returns undefined when the key is missing, so callers can fall back. */
  private translateShell(key: string): string | undefined {
    const value = translateInScope(this.transloco, 'shell', key);
    return !value || value.endsWith(key) ? undefined : value;
  }
}
