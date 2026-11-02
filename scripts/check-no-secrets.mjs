import { readFileSync } from 'node:fs';

/**
 * A PrimeNG license is a bearer token for someone else's PrimeUI account.
 * It belongs in PRIMENG_LICENSE / runtime-config at deploy time, never in git.
 */
const files = [
  'src/environments/environment.ts',
  'src/environments/environment.prod.ts',
  'public/runtime-config.js',
];

const jwt = /eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/;
let failed = false;

for (const file of files) {
  const text = readFileSync(file, 'utf8');
  if (jwt.test(text)) {
    console.error(
      `${file} contains a token. Inject PrimeNG licenses with PRIMENG_LICENSE, not a committed key.`,
    );
    failed = true;
  }
}

if (failed) process.exit(1);
console.log('No committed PrimeNG license in the frontend sources.');
