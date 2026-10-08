import { InjectionToken, isDevMode } from '@angular/core';
import { environment } from '../../../environments/environment';

declare global {
  interface Window {
    __TVO_API_URL__?: string;
  }
}

export function resolveApiUrl(): string {
  if (typeof window !== 'undefined') {
    const fromRuntime = window.__TVO_API_URL__?.trim();
    if (fromRuntime) {
      return fromRuntime.replace(/\/$/, '');
    }
    if (environment.production || !isDevMode()) {
      throw new Error(
        'Missing window.__TVO_API_URL__. Ensure /runtime-config.js loads before the app bootstrap.',
      );
    }
  }
  return environment.apiUrl.replace(/\/$/, '');
}

export const API_URL = new InjectionToken<string>('API_URL', {
  providedIn: 'root',
  factory: resolveApiUrl,
});
