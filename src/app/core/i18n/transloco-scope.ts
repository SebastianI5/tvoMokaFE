import { TranslocoService } from '@jsverse/transloco';
import { forkJoin, Observable } from 'rxjs';

/** Transloco scoped bundles use `{scope}/{lang}` (e.g. `shell/en`). */
export function scopeLangPath(scope: string, lang: string): string {
  return `${scope}/${lang}`;
}

/**
 * Loads the active language plus a scoped bundle the same way `*transloco` does.
 * Never pass a bare scope to `TranslocoService.load()` — it falls back to root `en` only.
 */
export function loadTranslocoScope(
  transloco: TranslocoService,
  scope: string,
): Observable<[unknown, unknown]> {
  const lang = transloco.getActiveLang();
  return forkJoin([
    transloco.load(lang),
    transloco.load(scopeLangPath(scope, lang)),
  ]);
}

/**
 * Translate a key inside a loaded scope.
 * After load, keys live on the active lang as `{scope}.{key}` (flattened).
 */
export function translateInScope(
  transloco: TranslocoService,
  scope: string,
  key: string,
  params: Record<string, unknown> = {},
): string {
  const lang = transloco.getActiveLang();
  const scopedKey = key.startsWith(`${scope}.`) ? key : `${scope}.${key}`;
  return transloco.translate(scopedKey, params, lang);
}
