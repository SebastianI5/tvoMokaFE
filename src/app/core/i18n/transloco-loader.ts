import { Injectable } from '@angular/core';
import { Translation, TranslocoLoader } from '@jsverse/transloco';
import { Observable, of, throwError } from 'rxjs';

import en from '../../../assets/i18n/en.json';
import it from '../../../assets/i18n/it.json';
import adminEn from '../../../assets/i18n/admin/en.json';
import adminIt from '../../../assets/i18n/admin/it.json';
import authEn from '../../../assets/i18n/auth/en.json';
import authIt from '../../../assets/i18n/auth/it.json';
import platformEn from '../../../assets/i18n/platform/en.json';
import platformIt from '../../../assets/i18n/platform/it.json';
import shellEn from '../../../assets/i18n/shell/en.json';
import shellIt from '../../../assets/i18n/shell/it.json';

/**
 * Inline loader — no HTTP. Required for Angular SSR so scopes never hit
 * aborted relative requests to localhost during server render.
 */
const TRANSLATIONS: Record<string, Translation> = {
  en: en as Translation,
  it: it as Translation,
  'shell/en': shellEn as Translation,
  'shell/it': shellIt as Translation,
  'auth/en': authEn as Translation,
  'auth/it': authIt as Translation,
  'admin/en': adminEn as Translation,
  'admin/it': adminIt as Translation,
  // The whole /platform area requests this scope. It was missing here, so a
  // signed-in ROOT landed on a blank page: Transloco rejected the load with
  // "Missing translation bundle: platform/en" and the template never rendered.
  // Adding a scope means adding it in three places — the bundle files, this
  // map, and `scripts/check-i18n.mjs` — and only the first was done.
  'platform/en': platformEn as Translation,
  'platform/it': platformIt as Translation,
};

@Injectable({ providedIn: 'root' })
export class TranslocoHttpLoader implements TranslocoLoader {
  getTranslation(lang: string): Observable<Translation> {
    const translation = TRANSLATIONS[lang];
    if (!translation) {
      return throwError(() => new Error(`Missing translation bundle: ${lang}`));
    }
    return of(translation);
  }
}
