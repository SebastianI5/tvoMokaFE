import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dest = join(root, 'openapi', 'openapi.json');
const siblingBe = join(root, '..', 'tvoMokaBE', 'openapi', 'openapi.json');

mkdirSync(dirname(dest), { recursive: true });

const curl = spawnSync(
  'curl',
  ['-sf', 'http://localhost:3000/docs-json', '-o', dest],
  { stdio: 'inherit' },
);

if (curl.status === 0 && existsSync(dest)) {
  console.log('OpenAPI synced from live API (/docs-json).');
  process.exit(0);
}

if (existsSync(siblingBe)) {
  copyFileSync(siblingBe, dest);
  console.log('OpenAPI copied from ../tvoMokaBE/openapi/openapi.json');
  process.exit(0);
}

if (existsSync(dest)) {
  console.warn(
    'OpenAPI sync skipped (no API, no sibling BE file); keeping existing openapi/openapi.json.',
  );
  process.exit(0);
}

console.error(
  'OpenAPI contract missing: no live API, no BE openapi.json, no committed FE copy. See openapi/README.md.',
);
process.exit(1);
