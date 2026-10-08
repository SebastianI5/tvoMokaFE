import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { Button } from 'primeng/button';
import { Drawer } from 'primeng/drawer';
import { AuthService } from '../../core/auth/auth.service';
import { AuthStore } from '../../core/auth/auth.store';

/**
 * Chrome for the platform area.
 *
 * Deliberately does not read `WorkspaceStore`: a platform operator is not
 * inside any company, and showing one tenant's name and colours while they
 * administer all of them is how someone ends up acting on the wrong
 * customer. The dark bar and the fixed "Platform" label exist to make the
 * context unmistakable at a glance.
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
  ],
  template: `
    <div
      class="platform-shell"
      *transloco="let t; scope: 'platform'; prefix: 'platform'"
    >
      <aside class="sidebar desktop-only">
        <div class="sidebar-brand">
          <span class="brand-mark" aria-hidden="true">
            <i class="pi pi-server"></i>
          </span>
          <span class="brand-name">{{ t('shell.title') }}</span>
        </div>
        <nav class="nav">
          <a class="nav-link" routerLink="/platform/companies" routerLinkActive="active">
            <i class="pi pi-building"></i>
            <span>{{ t('shell.companies') }}</span>
          </a>
          <a class="nav-link" routerLink="/platform/audit" routerLinkActive="active">
            <i class="pi pi-history"></i>
            <span>{{ t('shell.audit') }}</span>
          </a>
        </nav>
      </aside>

      <p-drawer [(visible)]="mobileNavOpen" position="left" [modal]="true">
        <div class="sidebar-brand">
          <span class="brand-mark" aria-hidden="true">
            <i class="pi pi-server"></i>
          </span>
          <span class="brand-name">{{ t('shell.title') }}</span>
        </div>
        <nav class="nav">
          <a
            class="nav-link"
            routerLink="/platform/companies"
            routerLinkActive="active"
            (click)="mobileNavOpen.set(false)"
          >
            <i class="pi pi-building"></i>
            <span>{{ t('shell.companies') }}</span>
          </a>
          <a
            class="nav-link"
            routerLink="/platform/audit"
            routerLinkActive="active"
            (click)="mobileNavOpen.set(false)"
          >
            <i class="pi pi-history"></i>
            <span>{{ t('shell.audit') }}</span>
          </a>
        </nav>
      </p-drawer>

      <div class="main">
        <header class="topbar">
          <p-button
            class="mobile-only"
            icon="pi pi-bars"
            severity="secondary"
            [text]="true"
            [ariaLabel]="t('shell.openNav')"
            (onClick)="mobileNavOpen.set(true)"
          />
          <span class="context-badge">{{ t('shell.badge') }}</span>
          <span class="spacer"></span>
          <span class="actor">{{ store.user()?.email }}</span>
          <p-button
            icon="pi pi-sign-out"
            severity="secondary"
            [text]="true"
            [ariaLabel]="t('shell.logout')"
            (onClick)="logout()"
          />
        </header>
        <main class="content">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: `
    .platform-shell {
      display: flex;
      height: 100dvh;
      overflow: hidden;
      background: var(--tvo-canvas, #f4f6f8);
    }
    .sidebar {
      width: 15.5rem;
      flex-shrink: 0;
      overflow-y: auto;
      border-right: 1px solid var(--p-surface-800);
      background: var(--p-surface-900);
      padding: 1rem 0.75rem;
    }
    .sidebar-brand {
      display: flex;
      align-items: center;
      gap: 0.625rem;
      padding: 0.35rem 0.75rem 1.15rem;
      color: #fff;
      font-weight: 700;
      font-size: 1rem;
      letter-spacing: -0.03em;
    }
    .brand-mark {
      display: grid;
      place-items: center;
      width: 1.75rem;
      height: 1.75rem;
      border-radius: 8px;
      background: var(--p-primary-500);
      color: #fff;
      font-size: 0.8rem;
    }
    .nav {
      display: flex;
      flex-direction: column;
      gap: 0.125rem;
    }
    .nav-link {
      display: flex;
      align-items: center;
      gap: 0.7rem;
      min-height: 2.5rem;
      padding: 0.45rem 0.75rem;
      border-radius: 8px;
      color: var(--p-surface-300);
      font-size: 0.875rem;
      font-weight: 500;
      text-decoration: none;
      transition: background-color 160ms ease, color 160ms ease;
    }
    .nav-link i {
      width: 1.1rem;
      font-size: 0.95rem;
      text-align: center;
    }
    @media (hover: hover) and (pointer: fine) {
      .nav-link:hover {
        background: var(--p-surface-800);
        color: #fff;
      }
    }
    .nav-link.active {
      background: var(--p-surface-800);
      color: #fff;
    }
    .main {
      flex: 1;
      min-width: 0;
      min-height: 0;
      display: flex;
      flex-direction: column;
    }
    .topbar {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex-shrink: 0;
      padding: 0.6rem 1.25rem;
      border-bottom: 1px solid var(--p-surface-200);
      background: var(--p-surface-0);
    }
    /* Always visible: the operator must never be unsure which side they are on. */
    .context-badge {
      padding: 0.2rem 0.6rem;
      border-radius: 999px;
      background: var(--p-surface-900);
      color: #fff;
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    .spacer { flex: 1; }
    .actor {
      color: var(--p-surface-600);
      font-size: 0.85rem;
    }
    .content {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: 1.5rem 1.25rem 3rem;
    }
    .desktop-only { display: block; }
    .mobile-only { display: none; }
    @media (max-width: 960px) {
      .desktop-only { display: none; }
      .mobile-only { display: inline-flex; }
      .content { padding: 1rem 0.9rem 2.5rem; }
    }
  `,
})
export class PlatformShellComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly store = inject(AuthStore);

  protected readonly mobileNavOpen = signal(false);

  protected logout(): void {
    this.auth.logout().subscribe({
      next: () => void this.router.navigateByUrl('/login'),
      error: () => void this.router.navigateByUrl('/login'),
    });
  }
}
