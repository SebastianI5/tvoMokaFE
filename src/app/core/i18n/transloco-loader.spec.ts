import { firstValueFrom } from 'rxjs';
import { TranslocoHttpLoader } from './transloco-loader';

/**
 * Every scope the application asks for must be registered in the loader.
 *
 * Adding a scope means touching three places — the bundle JSON, the loader's
 * map, and `scripts/check-i18n.mjs` — and the `platform` scope had only the
 * first. The result was invisible to every existing check: the bundles existed
 * and were translated, the build passed, and the i18n script did not know the
 * scope at all. A signed-in ROOT simply got a blank page with "Missing
 * translation bundle: platform/en" in the console.
 *
 * The list is hardcoded rather than scraped from source: a test that derives
 * its expectations the same way the code does would pass for the same wrong
 * reason. Adding a scope should require saying so here.
 */
describe('TranslocoHttpLoader', () => {
  const SCOPES = ['shell', 'auth', 'admin', 'platform'] as const;
  const LANGS = ['en', 'it'] as const;

  let loader: TranslocoHttpLoader;

  beforeEach(() => {
    loader = new TranslocoHttpLoader();
  });

  it.each(LANGS)('serves the root bundle for %s', async (lang) => {
    const translation = await firstValueFrom(loader.getTranslation(lang));
    expect(translation).toBeTruthy();
  });

  // The case that was broken: `platform/en` threw instead of resolving.
  it.each(SCOPES.flatMap((scope) => LANGS.map((lang) => [scope, lang] as const)))(
    'serves the %s scope for %s',
    async (scope, lang) => {
      const translation = await firstValueFrom(loader.getTranslation(`${scope}/${lang}`));
      expect(translation).toBeTruthy();
      expect(Object.keys(translation).length).toBeGreaterThan(0);
    },
  );

  it('keeps en and it structurally in step for every scope', async () => {
    const flatten = (obj: unknown, prefix = ''): string[] => {
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return [prefix];
      return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
        flatten(v, prefix ? `${prefix}.${k}` : k),
      );
    };

    for (const scope of SCOPES) {
      const [en, it] = await Promise.all(
        LANGS.map((lang) => firstValueFrom(loader.getTranslation(`${scope}/${lang}`))),
      );
      // A key present in one locale and not the other renders as its own key
      // path to whoever is using the other language.
      expect(flatten(it).sort()).toEqual(flatten(en).sort());
    }
  });

  it('rejects an unknown bundle rather than resolving empty', async () => {
    // Failing loudly is what surfaced the platform bug at all. Returning `{}`
    // would have rendered key paths on screen and been harder to trace.
    await expect(firstValueFrom(loader.getTranslation('nope/en'))).rejects.toThrow(
      /Missing translation bundle/,
    );
  });
});
