import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of } from 'rxjs';
import { API_URL } from '../core/api/api.config';
import { AuthService } from '../core/auth/auth.service';
import { WorkspaceStore } from '../core/workspace/workspace.store';
import { AppShellComponent } from './app-shell/app-shell.component';
import { PlatformShellComponent } from './platform-shell/platform-shell.component';

const langs = {
  en: {
    'shell.user.profile': 'Profile',
    'shell.user.logout': 'Sign out',
    'shell.nav.search': 'Search',
  },
  'shell/en': {
    user: { profile: 'Profile', logout: 'Sign out' },
    nav: {
      search: 'Search',
      searchPlaceholder: 'Search a page',
      searchEmpty: 'No pages',
      hideSidebar: 'Hide sidebar',
      menu: 'Open menu',
    },
  },
  'platform/en': {
    shell: {
      title: 'Platform',
      companies: 'Companies',
      audit: 'Activity log',
      search: 'Search',
      searchPlaceholder: 'Search a page',
      searchEmpty: 'No pages',
      openNav: 'Open menu',
      hideSidebar: 'Hide sidebar',
      profile: 'Profile',
    },
  },
};

async function setup(shell: typeof PlatformShellComponent | typeof AppShellComponent) {
  await TestBed.configureTestingModule({
    imports: [
      shell,
      TranslocoTestingModule.forRoot({
        preloadLangs: true,
        langs,
        translocoConfig: {
          availableLangs: ['en'],
          defaultLang: 'en',
        },
      }),
    ],
    providers: [
      provideRouter([]),
      provideHttpClient(),
      { provide: API_URL, useValue: 'http://api.test' },
      {
        provide: AuthService,
        useValue: {
          logout: () => of(null),
          displayName: (
            user: {
              firstName?: string | null;
              lastName?: string | null;
              email?: string;
            } | null,
          ) => {
            if (!user) return '';
            const name = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
            return name || user.email || '';
          },
        },
      },
    ],
  }).compileComponents();

  TestBed.inject(WorkspaceStore).apply({
    name: 'Acme Tenant',
    defaultLocale: 'en',
  });
}

describe('shell chrome', () => {
  it('names the platform shell Platform and never the tenant workspace', async () => {
    await setup(PlatformShellComponent);
    const fixture = TestBed.createComponent(PlatformShellComponent);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Platform');
    expect(text).not.toContain('Acme Tenant');
    expect(fixture.nativeElement.querySelector('a[href="/app/users"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('a[href="/platform/companies"]')).not.toBeNull();
  });

  it('names the tenant shell after the workspace', async () => {
    await setup(AppShellComponent);
    const fixture = TestBed.createComponent(AppShellComponent);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Acme Tenant');
    expect(fixture.nativeElement.querySelector('.brand-name')?.textContent).toContain(
      'Acme Tenant',
    );
  });
});
