import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { catchError, filter, map, of, switchMap } from 'rxjs';
import { Button } from 'primeng/button';
import { Drawer } from 'primeng/drawer';
import { AuthStore } from '../../core/auth/auth.store';
import {
  loadTranslocoScope,
  translateInScope,
} from '../../core/i18n/transloco-scope';
import { MenuService } from '../../core/menu/menu.service';
import { MenuTreeNode } from '../../core/menu/menu.models';
import { AdminApiService } from '../../core/admin/admin-api.service';
import { WorkspaceStore } from '../../core/workspace/workspace.store';
import { NotionIconComponent, notionIconName } from '../notion-icon/notion-icon.component';
import { FinderItem, PageFinderComponent } from '../page-finder/page-finder.component';
import { SidebarAccountComponent } from '../sidebar-account/sidebar-account.component';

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
    NotionIconComponent,
    PageFinderComponent,
    SidebarAccountComponent,
  ],
  styleUrl: '../shell-chrome.scss',
  template: `
    <div class="app-shell" *transloco="let t; scope: 'shell'; prefix: 'shell'">
      @if (!sidebarHidden()) {
        <aside class="sidebar desktop-only">
          <div class="sidebar-brand">
            <span class="brand-mark" aria-hidden="true">{{ workspace.initial() }}</span>
            <span class="brand-name">{{ workspace.name() }}</span>
          </div>
          <button type="button" class="nav-link nav-search" (click)="finder.openFinder()">
            <app-notion-icon name="search" />
            <span>{{ t('nav.search') }}</span>
            <kbd>{{ finder.shortcut }}</kbd>
          </button>
          <nav class="nav" [attr.aria-label]="workspace.name()">
            @for (item of menuItems(); track item.routerLink) {
              <a
                class="nav-link"
                [routerLink]="item.routerLink"
                routerLinkActive="active"
              >
                <app-notion-icon [name]="iconName(item.icon)" />
                <span>{{ item.label }}</span>
              </a>
            }
          </nav>
          <app-sidebar-account profileLink="/app/profile" />
        </aside>
      }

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
        <button
          type="button"
          class="nav-link nav-search"
          (click)="mobileNavOpen = false; finder.openFinder()"
        >
          <app-notion-icon name="search" />
          <span>{{ t('nav.search') }}</span>
          <kbd>{{ finder.shortcut }}</kbd>
        </button>
        <nav class="nav" [attr.aria-label]="workspace.name()">
          @for (item of menuItems(); track item.routerLink) {
            <a
              class="nav-link"
              [routerLink]="item.routerLink"
              routerLinkActive="active"
              (click)="mobileNavOpen = false"
            >
              <app-notion-icon [name]="iconName(item.icon)" />
              <span>{{ item.label }}</span>
            </a>
          }
          </nav>
        <app-sidebar-account profileLink="/app/profile" />
      </p-drawer>

      <app-page-finder
        #finder
        [items]="finderItems()"
        [searchLabel]="t('nav.search')"
        [placeholder]="t('nav.searchPlaceholder')"
        [emptyLabel]="t('nav.searchEmpty')"
        (picked)="mobileNavOpen = false"
      />

      <div class="shell-main">
        <header class="topbar">
          <button
            type="button"
            class="icon-btn desktop-only"
            (click)="sidebarHidden.set(!sidebarHidden())"
            [attr.aria-label]="sidebarHidden() ? t('nav.menu') : t('nav.hideSidebar')"
            [attr.aria-expanded]="!sidebarHidden()"
          >
            <app-notion-icon name="panel" />
          </button>
          <p-button
            class="mobile-only"
            icon="pi pi-bars"
            [text]="true"
            (onClick)="mobileNavOpen = true"
            [ariaLabel]="t('nav.menu')"
          />
          <nav class="crumb" [attr.aria-label]="workspace.name()">
            <span class="crumb-parent">{{ workspace.name() }}</span>
            @if (activeCrumb()) {
              <span class="crumb-sep" aria-hidden="true">/</span>
              <span class="crumb-current">
                <app-notion-icon [name]="activeIcon()" />
                <span>{{ activeCrumb() }}</span>
              </span>
            }
          </nav>
          @if (sidebarHidden()) {
            <div class="top-account desktop-only">
              <app-sidebar-account profileLink="/app/profile" variant="avatar" />
            </div>
          }
          <div class="top-account mobile-only">
            <app-sidebar-account profileLink="/app/profile" variant="avatar" />
          </div>
        </header>
        <main class="content">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class AppShellComponent {
  private readonly menuService = inject(MenuService);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);
  private readonly adminApi = inject(AdminApiService);
  readonly store = inject(AuthStore);
  readonly workspace = inject(WorkspaceStore);

  readonly sidebarHidden = signal(false);
  readonly finderItems = computed<FinderItem[]>(() => {
    const pages = this.menuItems().flatMap((item) =>
      item.routerLink
        ? [{ label: item.label, icon: item.icon ?? null, routerLink: item.routerLink }]
        : [],
    );
    return [
      ...pages,
      {
        label: translateInScope(this.transloco, 'shell', 'user.profile'),
        icon: 'pi pi-user',
        routerLink: '/app/profile',
      },
    ];
  });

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

  iconName(icon?: string | null): string {
    return notionIconName(icon);
  }

  activeIcon(): string {
    const path = this.router.url.split('?')[0];
    const match = this.menuItems().find(
      (item) =>
        !!item.routerLink &&
        (path === item.routerLink || path.startsWith(item.routerLink + '/')),
    );
    if (match) return notionIconName(match.icon);
    if (path.startsWith('/app/profile')) return 'user';
    return 'page';
  }

  activeCrumb(): string {
    const path = this.router.url.split('?')[0];
    const match = this.menuItems().find(
      (item) =>
        !!item.routerLink &&
        (path === item.routerLink || path.startsWith(item.routerLink + '/')),
    );
    if (match) return match.label;
    if (path.startsWith('/app/profile')) {
      return translateInScope(this.transloco, 'shell', 'user.profile');
    }
    return '';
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
