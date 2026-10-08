import { Component, OnInit, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { AuthStore } from '../../../core/auth/auth.store';
import { PERMISSIONS, PermissionKey } from '../../../core/auth/permissions.catalog';
import { loadTranslocoScope } from '../../../core/i18n/transloco-scope';

interface DashLink {
  titleKey: string;
  descKey: string;
  routerLink: string;
  permission?: PermissionKey;
}

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [RouterLink, TranslocoDirective],
  template: `
    <section class="page" *transloco="let t; scope: 'admin'; prefix: 'admin'">
      <header class="page-header">
        <h1>{{ t('dashboard.title') }}</h1>
        <p>{{ t('dashboard.description') }}</p>
      </header>

      <div class="grid">
        @for (link of links(); track link.routerLink) {
          <a class="card" [routerLink]="link.routerLink">
            <h2>{{ t(link.titleKey) }}</h2>
            <p>{{ t(link.descKey) }}</p>
            <i class="pi pi-arrow-right" aria-hidden="true"></i>
          </a>
        }
      </div>
    </section>
  `,
  styles: `
    .page-header {
      margin-bottom: 1.5rem;
    }
    .page-header h1 {
      margin: 0 0 0.35rem;
    }
    .page-header p {
      margin: 0;
      color: var(--p-text-muted-color);
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
      gap: 1rem;
    }
    .card {
      display: grid;
      grid-template-columns: 1fr auto;
      column-gap: 0.75rem;
      padding: 1.1rem 1.15rem;
      border: 1px solid var(--p-surface-200);
      border-radius: 12px;
      background: var(--p-surface-0);
      text-decoration: none;
      color: inherit;
      transition:
        border-color 160ms ease,
        background-color 160ms ease;
    }
    @media (hover: hover) and (pointer: fine) {
      .card:hover {
        border-color: var(--p-surface-300);
        background: var(--p-surface-50);
      }
    }
    .card:focus-visible {
      outline: 2px solid var(--p-primary-200);
      outline-offset: 2px;
    }
    .card h2 {
      margin: 0 0 0.3rem;
      grid-column: 1;
      font-size: 0.95rem;
      font-weight: 600;
      letter-spacing: -0.02em;
    }
    .card p {
      margin: 0;
      grid-column: 1;
      font-size: 0.8125rem;
      color: var(--p-text-muted-color);
      line-height: 1.45;
    }
    .card i {
      grid-column: 2;
      grid-row: 1 / span 2;
      align-self: center;
      color: var(--p-surface-400);
      font-size: 0.8rem;
    }
  `,
})
export class DashboardPageComponent implements OnInit {
  private readonly transloco = inject(TranslocoService);
  private readonly store = inject(AuthStore);

  private readonly allLinks: DashLink[] = [
    {
      titleKey: 'users.title',
      descKey: 'dashboard.usersCard',
      routerLink: '/app/users',
      permission: PERMISSIONS.USERS_READ,
    },
    {
      titleKey: 'roles.title',
      descKey: 'dashboard.rolesCard',
      routerLink: '/app/roles',
      permission: PERMISSIONS.ROLES_MANAGE,
    },
    {
      titleKey: 'settings.title',
      descKey: 'dashboard.settingsCard',
      routerLink: '/app/settings',
      permission: PERMISSIONS.SETTINGS_READ,
    },
    {
      titleKey: 'audit.title',
      descKey: 'dashboard.auditCard',
      routerLink: '/app/audit',
      permission: PERMISSIONS.AUDIT_READ,
    },
  ];

  readonly links = computed(() =>
    this.allLinks.filter((l) => !l.permission || this.store.hasPermission(l.permission)),
  );

  ngOnInit(): void {
    loadTranslocoScope(this.transloco, 'admin').subscribe();
  }
}
