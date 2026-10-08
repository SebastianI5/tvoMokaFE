import { RenderMode } from '@angular/ssr';
import { serverRoutes } from './app.routes.server';

function isAppServerPath(path: string): boolean {
  return path === 'app' || path.startsWith('app/') || path === 'app/**';
}

function isPlatformServerPath(path: string): boolean {
  return (
    path === 'platform' ||
    path.startsWith('platform/') ||
    path === 'platform/**'
  );
}

describe('app.routes.server', () => {
  it('keeps every app/** server route on RenderMode.Client', () => {
    const appRoutes = serverRoutes.filter((route) =>
      isAppServerPath(route.path),
    );

    expect(appRoutes.length).toBeGreaterThan(0);

    for (const route of appRoutes) {
      expect(route.renderMode, route.path).toBe(RenderMode.Client);
    }
  });

  it('registers a catch-all app/** client route', () => {
    expect(serverRoutes.some((r) => r.path === 'app/**')).toBe(true);
  });

  it('keeps every platform/** server route on RenderMode.Client', () => {
    // rootGuard denies on the server, so anything rendered there would be a
    // redirect the browser has to undo — and the platform area must never be
    // reachable in server-rendered HTML.
    const platformRoutes = serverRoutes.filter((route) =>
      isPlatformServerPath(route.path),
    );

    expect(platformRoutes.length).toBeGreaterThan(0);

    for (const route of platformRoutes) {
      expect(route.renderMode, route.path).toBe(RenderMode.Client);
    }
  });

  it('registers a catch-all platform/** client route', () => {
    expect(serverRoutes.some((r) => r.path === 'platform/**')).toBe(true);
  });
});
