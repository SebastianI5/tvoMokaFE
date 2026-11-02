import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { Button } from 'primeng/button';
import { Drawer } from 'primeng/drawer';
import { NotionIconComponent } from '../notion-icon/notion-icon.component';
import { PageFinderComponent } from '../page-finder/page-finder.component';
import { SidebarAccountComponent } from '../sidebar-account/sidebar-account.component';

/**
 * Chrome for the platform area.
 *
 * Deliberately does not read `WorkspaceStore`: a platform operator is not
 * inside any company, and showing one tenant's name while they administer
 * all of them is how someone ends up acting on the wrong customer. The
 * sidebar is named Piattaforma and never a company.
 */
@Component({
  selector: 'platform-shell',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    TranslocoDirective,
    Button,
    Drawer,
    NotionIconComponent,
    PageFinderComponent,
    SidebarAccountComponent,
  ],
  styleUrl: '../shell-chrome.scss',
  template: `
    <div
      class="platform-shell"
      *transloco="let t; scope: 'platform'; prefix: 'platform'"
    >
      @if (!sidebarHidden()) {
        <aside class="sidebar desktop-only">
          <div class="sidebar-brand">
            <span class="brand-mark" aria-hidden="true">
              <app-notion-icon name="server" size="sm" />
            </span>
            <span class="brand-name">{{ t('shell.title') }}</span>
          </div>
          <button type="button" class="nav-link nav-search" (click)="finder.openFinder()">
            <app-notion-icon name="search" />
            <span>{{ t('shell.search') }}</span>
            <kbd>{{ finder.shortcut }}</kbd>
          </button>
          <nav class="nav" [attr.aria-label]="t('shell.title')">
            <a class="nav-link" routerLink="/platform/companies" routerLinkActive="active">
              <app-notion-icon name="building" />
              <span>{{ t('shell.companies') }}</span>
            </a>
            <a class="nav-link" routerLink="/platform/audit" routerLinkActive="active">
              <app-notion-icon name="audit" />
              <span>{{ t('shell.audit') }}</span>
            </a>
          </nav>
          <app-sidebar-account profileLink="/platform/profile" />
        </aside>
      }

      <p-drawer
        [visible]="mobileNavOpen()"
        (visibleChange)="mobileNavOpen.set($event)"
        position="left"
        [modal]="true"
        styleClass="mobile-drawer"
      >
        <div class="sidebar-brand">
          <span class="brand-mark" aria-hidden="true">
            <app-notion-icon name="server" size="sm" />
          </span>
          <span class="brand-name">{{ t('shell.title') }}</span>
        </div>
        <button
          type="button"
          class="nav-link nav-search"
          (click)="mobileNavOpen.set(false); finder.openFinder()"
        >
          <app-notion-icon name="search" />
          <span>{{ t('shell.search') }}</span>
          <kbd>{{ finder.shortcut }}</kbd>
        </button>
        <nav class="nav" [attr.aria-label]="t('shell.title')">
          <a
            class="nav-link"
            routerLink="/platform/companies"
            routerLinkActive="active"
            (click)="mobileNavOpen.set(false)"
          >
            <app-notion-icon name="building" />
            <span>{{ t('shell.companies') }}</span>
          </a>
          <a
            class="nav-link"
            routerLink="/platform/audit"
            routerLinkActive="active"
            (click)="mobileNavOpen.set(false)"
          >
            <app-notion-icon name="audit" />
            <span>{{ t('shell.audit') }}</span>
          </a>
          </nav>
        <app-sidebar-account profileLink="/platform/profile" />
      </p-drawer>

      <app-page-finder
        #finder
        [items]="[
          { label: t('shell.companies'), icon: 'pi pi-building', routerLink: '/platform/companies' },
          { label: t('shell.audit'), icon: 'pi pi-history', routerLink: '/platform/audit' },
          { label: t('shell.profile'), icon: 'pi pi-user', routerLink: '/platform/profile' }
        ]"
        [searchLabel]="t('shell.search')"
        [placeholder]="t('shell.searchPlaceholder')"
        [emptyLabel]="t('shell.searchEmpty')"
        (picked)="mobileNavOpen.set(false)"
      />

      <div class="shell-main">
        <header class="topbar">
          <button
            type="button"
            class="icon-btn desktop-only"
            (click)="sidebarHidden.set(!sidebarHidden())"
            [attr.aria-label]="sidebarHidden() ? t('shell.openNav') : t('shell.hideSidebar')"
            [attr.aria-expanded]="!sidebarHidden()"
          >
            <app-notion-icon name="panel" />
          </button>
          <p-button
            class="mobile-only"
            icon="pi pi-bars"
            severity="secondary"
            [text]="true"
            [ariaLabel]="t('shell.openNav')"
            (onClick)="mobileNavOpen.set(true)"
          />
          <nav class="crumb" [attr.aria-label]="t('shell.title')">
            <span class="crumb-parent">{{ t('shell.title') }}</span>
            <span class="crumb-sep" aria-hidden="true">/</span>
            <span class="crumb-current">
              <app-notion-icon [name]="sectionIcon()" />
              <span>{{ sectionLabel(t) }}</span>
            </span>
          </nav>
          @if (sidebarHidden()) {
            <div class="top-account desktop-only">
              <app-sidebar-account profileLink="/platform/profile" variant="avatar" />
            </div>
          }
          <div class="top-account mobile-only">
            <app-sidebar-account profileLink="/platform/profile" variant="avatar" />
          </div>
        </header>
        <main class="content">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class PlatformShellComponent {
  private readonly router = inject(Router);

  protected readonly mobileNavOpen = signal(false);
  protected readonly sidebarHidden = signal(false);

  protected section(): 'companies' | 'audit' | 'profile' {
    const url = this.router.url;
    if (url.includes('/platform/audit')) return 'audit';
    if (url.includes('/platform/profile')) return 'profile';
    return 'companies';
  }

  protected sectionIcon(): string {
    const section = this.section();
    if (section === 'audit') return 'audit';
    if (section === 'profile') return 'user';
    return 'building';
  }

  protected sectionLabel(t: (key: string) => string): string {
    const section = this.section();
    if (section === 'audit') return t('shell.audit');
    if (section === 'profile') return t('shell.profile');
    return t('shell.companies');
  }
}
