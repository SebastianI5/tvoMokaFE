import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { catchError, filter, map, of, switchMap } from 'rxjs';
import { MenuItem } from 'primeng/api';
import { Avatar } from 'primeng/avatar';
import { Button } from 'primeng/button';
import { Drawer } from 'primeng/drawer';
import { Menu } from 'primeng/menu';
import { AuthService } from '../../core/auth/auth.service';
import { AuthStore } from '../../core/auth/auth.store';
import {
  loadTranslocoScope,
  translateInScope,
} from '../../core/i18n/transloco-scope';
import { MenuService } from '../../core/menu/menu.service';
import { MenuTreeNode } from '../../core/menu/menu.models';
import { AdminApiService } from '../../core/admin/admin-api.service';
import { WorkspaceStore } from '../../core/workspace/workspace.store';

type NavItem = {
  label: string;
  icon?: string;
  routerLink?: string;
};

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    TranslocoDirective,
    Button,
    Drawer,
    Menu,
    Avatar,
  ],
  template: `
    <div class="app-shell" *transloco="let t; scope: 'shell'; prefix: 'shell'">
      <aside class="sidebar desktop-only">
        <div class="sidebar-brand">
          <span class="brand-mark" aria-hidden="true">{{ workspace.initial() }}</span>
          <span class="brand-name">{{ workspace.name() }}</span>
        </div>
        <nav class="nav">
          @for (item of menuItems(); track item.routerLink) {
            <a
              class="nav-link"
              [routerLink]="item.routerLink"
              routerLinkActive="active"
            >
              @if (item.icon) {
                <i [class]="item.icon"></i>
              }
              <span>{{ item.label }}</span>
            </a>
          }
        </nav>
      </aside>

      <p-drawer
        [(visible)]="mobileNavOpen"
        position="left"
        [modal]="true"
        styleClass="mobile-drawer"
      >
        <div class="sidebar-brand">
          <span class="brand-mark" aria-hidden="true">{{ workspace.initial() }}</span>
          <span class="brand-name">{{ workspace.name() }}</span>
        </div>
        <nav class="nav">
          @for (item of menuItems(); track item.routerLink) {
            <a
              class="nav-link"
              [routerLink]="item.routerLink"
              routerLinkActive="active"
              (click)="mobileNavOpen = false"
            >
              @if (item.icon) {
                <i [class]="item.icon"></i>
              }
              <span>{{ item.label }}</span>
            </a>
          }
        </nav>
      </p-drawer>

      <div class="shell-main">
        <header class="topbar">
          <p-button
            class="mobile-only"
            icon="pi pi-bars"
            [text]="true"
            (onClick)="mobileNavOpen = true"
            [ariaLabel]="t('nav.menu')"
          />
          <span class="topbar-spacer"></span>
          <button
            type="button"
            class="user-trigger"
            [attr.aria-label]="displayName()"
            aria-haspopup="menu"
            (click)="userMenu.toggle($event)"
          >
            <span class="user-trigger__identity">
              <p-avatar
                [label]="userInitials()"
                shape="circle"
                styleClass="user-trigger-avatar"
              />
              <span class="user-name">{{ displayName() }}</span>
            </span>
            <i class="pi pi-chevron-down user-trigger__chevron" aria-hidden="true"></i>
          </button>
          <p-menu #userMenu [model]="userMenuItems()" [popup]="true" appendTo="body" />
        </header>
        <main class="content">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: `
    .app-shell {
      display: flex;
      min-height: 100dvh;
      background: var(--tvo-canvas, #f4f6f8);
    }
    .sidebar {
      width: 15.5rem;
      flex-shrink: 0;
      border-right: 1px solid var(--p-surface-200);
      background: var(--p-surface-0);
      padding: 1rem 0.75rem;
    }
    .sidebar-brand {
      display: flex;
      align-items: center;
      gap: 0.625rem;
      min-width: 0;
      padding: 0.35rem 0.75rem 1.15rem;
      color: var(--p-surface-900);
      font-weight: 700;
      font-size: 1rem;
      letter-spacing: -0.03em;
    }
    .brand-name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .brand-mark {
      display: grid;
      place-items: center;
      width: 1.75rem;
      height: 1.75rem;
      border-radius: 8px;
      background: var(--p-primary-700);
      color: #fff;
      font-size: 0.8rem;
      font-weight: 700;
      letter-spacing: 0;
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
      color: var(--p-surface-700);
      font-size: 0.875rem;
      font-weight: 500;
      text-decoration: none;
      transition: background-color 160ms ease, color 160ms ease;
    }
    .nav-link i {
      width: 1.1rem;
      color: var(--p-surface-500);
      font-size: 0.95rem;
      text-align: center;
    }
    @media (hover: hover) and (pointer: fine) {
      .nav-link:hover {
        background: var(--p-surface-100);
        color: var(--p-surface-900);
      }
    }
    .nav-link.active {
      background: var(--p-primary-50);
      color: var(--p-primary-800);
      font-weight: 600;
    }
    .nav-link.active i {
      color: var(--p-primary-700);
    }
    .shell-main {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .topbar {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      position: sticky;
      top: 0;
      z-index: 20;
      padding: 0.75rem 1.5rem;
      border-bottom: 1px solid var(--p-surface-200);
      background: color-mix(in srgb, var(--p-surface-0) 92%, transparent);
      backdrop-filter: blur(10px);
    }
    .topbar-spacer {
      flex: 1;
    }
    .user-trigger {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      min-height: 2.25rem;
      padding: 0.125rem 0.375rem 0.125rem 0.25rem;
      border: none;
      border-radius: 8px;
      background: transparent;
      cursor: pointer;
      color: var(--p-surface-800);
      font: inherit;
      font-size: 0.8125rem;
      font-weight: 500;
      letter-spacing: -0.01em;
      transition: background-color 120ms ease-out;
    }
    @media (hover: hover) and (pointer: fine) {
      .user-trigger:hover {
        background: var(--p-surface-100);
      }
      .user-trigger:hover .user-trigger__chevron {
        color: var(--p-surface-500);
      }
    }
    .user-trigger:active {
      transform: scale(0.98);
    }
    .user-trigger:focus-visible {
      outline: 2px solid var(--p-primary-200);
      outline-offset: 2px;
    }
    .user-trigger__identity {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      min-width: 0;
    }
    :host ::ng-deep .user-trigger-avatar {
      width: 1.625rem;
      height: 1.625rem;
      font-size: 0.625rem;
      font-weight: 600;
      flex-shrink: 0;
    }
    .user-trigger__chevron {
      flex-shrink: 0;
      margin-inline-start: 0.0625rem;
      color: var(--p-surface-400);
      font-size: 0.625rem;
      line-height: 1;
      transition: color 120ms ease-out;
    }
    .user-name {
      max-width: 11rem;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: var(--p-surface-700);
    }
    .content {
      flex: 1;
      padding: 1.5rem 1.75rem 2.5rem;
    }
    .mobile-only {
      display: none;
    }
    @media (max-width: 640px) {
      .desktop-only {
        display: none;
      }
      .mobile-only {
        display: inline-flex;
      }
      .content {
        padding: 1.25rem 1rem 2rem;
      }
      .user-name {
        display: none;
      }
      .user-trigger {
        gap: 0.25rem;
        padding: 0.125rem 0.25rem;
      }
      .user-trigger__identity {
        gap: 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .topbar {
        backdrop-filter: none;
      }
      .user-trigger:active {
        transform: none;
      }
    }
  `,
})
export class AppShellComponent {
  private readonly menuService = inject(MenuService);
  private readonly transloco = inject(TranslocoService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly adminApi = inject(AdminApiService);
  readonly store = inject(AuthStore);
  readonly workspace = inject(WorkspaceStore);

  private readonly user$ = toObservable(this.store.user);
  private readonly sessionReady$ = toObservable(
    computed(() => ({
      bootstrapped: this.store.bootstrapped(),
      user: this.store.user(),
    })),
  );

  mobileNavOpen = false;
  readonly menuItems = signal<NavItem[]>([]);
  private readonly menuTree = signal<MenuTreeNode[] | null>(null);

  constructor() {
    this.user$
      .pipe(
        switchMap((user) => {
          if (!user) {
            this.menuTree.set(null);
            this.menuItems.set([]);
            this.menuService.clear();
            return of(null);
          }
          return loadTranslocoScope(this.transloco, 'shell').pipe(
            switchMap(() => this.menuService.getMyMenu(true)),
          );
        }),
        filter((tree): tree is MenuTreeNode[] => tree !== null),
        takeUntilDestroyed(),
      )
      .subscribe((tree) => {
        this.menuTree.set(tree);
        this.applyMenuTree(tree);
      });

    this.sessionReady$
      .pipe(
        filter(({ bootstrapped, user }) => bootstrapped && user !== null),
        switchMap(() =>
          this.adminApi.getWorkspace().pipe(catchError(() => of(null))),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((workspace) => {
        if (workspace) this.workspace.apply(workspace);
      });

    this.transloco.langChanges$
      .pipe(
        switchMap(() => {
          const tree = this.menuTree();
          if (tree === null) {
            return of(null);
          }
          return loadTranslocoScope(this.transloco, 'shell').pipe(
            map(() => tree),
          );
        }),
        filter((tree): tree is MenuTreeNode[] => tree !== null),
        takeUntilDestroyed(),
      )
      .subscribe((tree) => this.applyMenuTree(tree));
  }

  displayName(): string {
    return this.auth.displayName(this.store.user());
  }

  userInitials(): string {
    const name = this.displayName();
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }

  userMenuItems(): MenuItem[] {
    return [
      {
        label: translateInScope(this.transloco, 'shell', 'user.profile'),
        icon: 'pi pi-user',
        command: () => void this.router.navigateByUrl('/app/profile'),
      },
      { separator: true },
      {
        label: translateInScope(this.transloco, 'shell', 'user.logout'),
        icon: 'pi pi-sign-out',
        command: () => this.auth.logout().subscribe(() => (window.location.href = '/login')),
      },
    ];
  }

  private applyMenuTree(tree: MenuTreeNode[]): void {
    this.menuItems.set(tree.length ? this.flattenMenu(tree) : this.fallbackMenu());
  }

  private flattenMenu(nodes: MenuTreeNode[]): NavItem[] {
    const items: NavItem[] = [];
    const walk = (list: MenuTreeNode[]) => {
      for (const node of list) {
        if (node.route) {
          items.push({
            label: translateInScope(this.transloco, 'shell', node.labelKey),
            icon: node.icon ?? undefined,
            routerLink: node.route,
          });
        }
        if (node.children?.length) walk(node.children);
      }
    };
    walk(nodes);
    return items;
  }

  private fallbackMenu(): NavItem[] {
    return [
      {
        label: translateInScope(this.transloco, 'shell', 'menu.dashboard'),
        icon: 'pi pi-home',
        routerLink: '/app/dashboard',
      },
    ];
  }
}
