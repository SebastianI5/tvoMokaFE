declare global {
  interface Window {
    __TVO_API_URL__?: string;
    __TVO_PRIMENG_LICENSE__?: string;
  }
}

import { environment } from '../../../environments/environment';

/** PrimeUI Community/Commercial key — runtime-config first, then environment. */
export function resolvePrimeNgLicense(): string | undefined {
  if (typeof window !== 'undefined') {
    const fromRuntime = window.__TVO_PRIMENG_LICENSE__?.trim();
    if (fromRuntime) {
      return fromRuntime;
    }
  }
  const fromEnv = environment.primeNgLicense?.trim();
  return fromEnv || undefined;
}
