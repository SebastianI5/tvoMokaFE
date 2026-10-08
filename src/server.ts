import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';
import { API_URL } from './app/core/api/api.config';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();

/** Helmet-like headers without adding a dependency */
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=()',
  );
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  next();
});

const publicApiUrl = (
  process.env['PUBLIC_API_URL'] ||
  process.env['API_URL'] ||
  'http://localhost:3000'
).replace(/\/$/, '');

const primeNgLicense = (process.env['PRIMENG_LICENSE'] || '').trim();

/** Runtime config for browser — overrides bake-time environment.apiUrl */
app.get('/runtime-config.js', (_req, res) => {
  const lines = [
    `window.__TVO_API_URL__=${JSON.stringify(publicApiUrl)};`,
  ];
  if (primeNgLicense) {
    lines.push(
      `window.__TVO_PRIMENG_LICENSE__=${JSON.stringify(primeNgLicense)};`,
    );
  }
  res
    .type('application/javascript')
    .set('Cache-Control', 'no-store')
    .send(lines.join('\n'));
});

app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

app.use((req, res, next) => {
  angularApp
    .handle(req, {
      providers: [{ provide: API_URL, useValue: publicApiUrl }],
    })
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }
    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

export const reqHandler = createNodeRequestHandler(app);
