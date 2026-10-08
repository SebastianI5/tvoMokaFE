#!/usr/bin/env node
/**
 * Compares Transloco keys used in FE source against scoped JSON bundles (en + it).
 * Exit 1 when any referenced key is missing or en/it structures diverge.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FE = path.resolve(__dirname, '..');
const srcDir = path.join(FE, 'src/app');

function flatten(obj, prefix = '') {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const p = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) keys.push(...flatten(v, p));
    else keys.push(p);
  }
  return keys;
}

function loadJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(FE, rel), 'utf8'));
}

const bundles = {
  root: { en: loadJson('src/assets/i18n/en.json'), it: loadJson('src/assets/i18n/it.json') },
  shell: { en: loadJson('src/assets/i18n/shell/en.json'), it: loadJson('src/assets/i18n/shell/it.json') },
  auth: { en: loadJson('src/assets/i18n/auth/en.json'), it: loadJson('src/assets/i18n/auth/it.json') },
  admin: { en: loadJson('src/assets/i18n/admin/en.json'), it: loadJson('src/assets/i18n/admin/it.json') },
  // The platform scope has shipped bundles since the platform area was added,
  // but this list was never extended — so all 83 of its keys were reported as
  // "unknown scope" and the check could not be used as a gate. The translations
  // were present the whole time; the checker was stale.
  platform: {
    en: loadJson('src/assets/i18n/platform/en.json'),
    it: loadJson('src/assets/i18n/platform/it.json'),
  },
};

const flat = {};
for (const [scope, langs] of Object.entries(bundles)) {
  flat[scope] = { en: new Set(flatten(langs.en)), it: new Set(flatten(langs.it)) };
}

function walk(dir, acc = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, acc);
    else if (/\.(ts|html)$/.test(e.name)) acc.push(p);
  }
  return acc;
}

const usages = [];
/**
 * Angular microsyntax prefixes keys with the directive name, so templates must use
 * `scope:` / `prefix:` (→ translocoScope / translocoPrefix), NOT the full aliases.
 */
const scopeBlockRe =
  /\*transloco="let t;\s*scope:\s*'([^']+)'(?:;\s*prefix:\s*'[^']+')?"/g;
const tKeyRe = /(?:^|[^\w])t\(\s*['"]([^'"]+)['"]/gm;
/**
 * A key built at runtime, such as `t('status.' + company.status)`.
 *
 * The regex above captures only the literal prefix, so these were reported as a
 * missing key named `status.` — a false positive that made the check unusable as
 * a gate while every value it can produce was present in both locales. Skipped
 * rather than resolved: the values come from the API, and guessing them here
 * would trade one wrong answer for another.
 */
const isDynamicKeyPrefix = (key) => key.endsWith('.');
/** translateInScope(transloco, scope, key, …) */
const translateInScopeRe =
  /translateInScope\s*\(\s*[^,]+,\s*['"](shell|auth|admin|platform)['"]\s*,\s*['"]([^'"]+)['"]/g;
const titleKeyRe = /titleKey:\s*['"]([^'"]+)['"]/g;
const descKeyRe = /descriptionKey:\s*['"]([^'"]+)['"]/g;

for (const file of walk(srcDir)) {
  const content = fs.readFileSync(file, 'utf8');
  const rel = path.relative(FE, file);

  let m;
  while ((m = translateInScopeRe.exec(content))) {
    usages.push({ scope: m[1], key: m[2], file: rel });
  }

  if (file.endsWith('app.routes.ts')) {
    while ((m = titleKeyRe.exec(content))) usages.push({ scope: 'admin', key: m[1], file: rel });
    while ((m = descKeyRe.exec(content))) usages.push({ scope: 'admin', key: m[1], file: rel });
  }

  const scopePositions = [];
  scopeBlockRe.lastIndex = 0;
  while ((m = scopeBlockRe.exec(content))) {
    scopePositions.push({ scope: m[1], start: m.index });
  }
  for (let i = 0; i < scopePositions.length; i++) {
    const start = scopePositions[i].start;
    const end = i + 1 < scopePositions.length ? scopePositions[i + 1].start : content.length;
    const block = content.slice(start, end);
    tKeyRe.lastIndex = 0;
    while ((m = tKeyRe.exec(block))) {
      usages.push({ scope: scopePositions[i].scope, key: m[1], file: rel });
    }
  }
}

for (const key of [
  'menu.dashboard',
  'menu.users',
  'menu.roles',
  'menu.settings',
  'menu.audit',
]) {
  usages.push({ scope: 'shell', key, file: 'BE menu seed labelKey' });
}

const missing = [];
const seen = new Set();
for (const u of usages) {
  const id = `${u.scope}:${u.key}`;
  if (seen.has(id)) continue;
  if (isDynamicKeyPrefix(u.key)) continue;
  seen.add(id);
  const scopeFlat = flat[u.scope];
  if (!scopeFlat) {
    missing.push({ ...u, lang: 'both', reason: 'unknown scope' });
    continue;
  }
  if (!scopeFlat.en.has(u.key)) missing.push({ ...u, lang: 'en' });
  if (!scopeFlat.it.has(u.key)) missing.push({ ...u, lang: 'it' });
}

let parityFailed = false;
for (const scope of Object.keys(flat)) {
  const enOnly = [...flat[scope].en].filter((k) => !flat[scope].it.has(k));
  const itOnly = [...flat[scope].it].filter((k) => !flat[scope].en.has(k));
  if (enOnly.length || itOnly.length) {
    parityFailed = true;
    console.error(`\n[parity] ${scope}:`);
    if (enOnly.length) console.error('  en only:', enOnly.join(', '));
    if (itOnly.length) console.error('  it only:', itOnly.join(', '));
  }
}

console.log(`Checked ${seen.size} unique key references.`);

if (missing.length) {
  console.error('\nMissing keys:');
  for (const m of missing) {
    console.error(`  [${m.scope}/${m.lang}] ${m.key} (${m.file})`);
  }
}

if (missing.length || parityFailed) {
  process.exit(1);
}

console.log('All referenced keys present; en/it parity OK.');
