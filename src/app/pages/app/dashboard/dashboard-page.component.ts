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

      <div class="page-list">
        @for (link of links(); track link.routerLink) {
          <a class="page-row" [routerLink]="link.routerLink">
            <span class="page-row-title">{{ t(link.titleKey) }}</span>
            <span class="page-row-desc">{{ t(link.descKey) }}</span>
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
    .page-list {
      display: flex;
      flex-direction: column;
      margin-top: 8px;
    }
    .page-row {
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: 8px 8px;
      border-radius: 4px;
      text-decoration: none;
      color: inherit;
      transition: background-color 120ms ease;
    }
    @media (hover: hover) and (pointer: fine) {
      .page-row:hover {
        background: rgba(55, 53, 47, 0.06);
      }
    }
    .page-row:focus-visible {
      outline: 2px solid #a7c9f1;
      outline-offset: 1px;
    }
    .page-row-title {
      font-size: 14px;
      font-weight: 500;
      color: #37352f;
    }
    .page-row-desc {
      font-size: 14px;
      line-height: 1.45;
      color: #615e59;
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
