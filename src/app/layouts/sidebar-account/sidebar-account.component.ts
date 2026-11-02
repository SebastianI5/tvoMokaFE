import { Component, ElementRef, HostListener, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { AuthService } from '../../core/auth/auth.service';
import { AuthStore } from '../../core/auth/auth.store';
import { loadTranslocoScope } from '../../core/i18n/transloco-scope';
import { NotionIconComponent } from '../notion-icon/notion-icon.component';

@Component({
  selector: 'app-sidebar-account',
  standalone: true,
  imports: [RouterLink, TranslocoDirective, NotionIconComponent],
  host: {
    '[class.is-avatar]': 'variant() === "avatar"',
  },
  template: `
    <div class="account" *transloco="let t; scope: 'shell'; prefix: 'shell'">
      <button
        type="button"
        class="account-trigger"
        aria-haspopup="menu"
        [attr.aria-expanded]="open()"
        [attr.aria-label]="name()"
        (click)="open.set(!open())"
      >
        <span class="account-avatar" aria-hidden="true">{{ initials() }}</span>
        @if (variant() === 'row') {
          <span class="account-copy">
            <span class="account-name">{{ name() }}</span>
            @if (showEmail()) {
              <span class="account-email">{{ email() }}</span>
            }
          </span>
        }
      </button>
      @if (open()) {
        <div class="account-menu" role="menu">
          <a
            class="account-item"
            role="menuitem"
            [routerLink]="profileLink()"
            (click)="open.set(false)"
          >
            <app-notion-icon name="user" />
            <span>{{ t('user.profile') }}</span>
          </a>
          <button type="button" class="account-item" role="menuitem" (click)="logout()">
            <app-notion-icon name="logout" />
            <span>{{ t('user.logout') }}</span>
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      position: relative;
      margin-top: auto;
    }
    :host.is-avatar {
      display: inline-flex;
      margin-top: 0;
    }
    .account {
      position: relative;
      border-top: 1px solid rgba(55, 53, 47, 0.09);
      padding-top: 6px;
    }
    :host.is-avatar .account {
      border-top: 0;
      padding-top: 0;
    }
    .account-trigger {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      min-height: 44px;
      padding: 4px 8px;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: #37352f;
      font: inherit;
      text-align: left;
      cursor: pointer;
      transition: background-color 120ms ease, transform 160ms cubic-bezier(0.23, 1, 0.32, 1);
    }
    :host.is-avatar .account-trigger {
      justify-content: center;
      width: 28px;
      min-height: 28px;
      padding: 0;
    }
    @media (hover: hover) and (pointer: fine) {
      .account-trigger:hover {
        background: rgba(55, 53, 47, 0.08);
      }
    }
    .account-trigger:focus-visible,
    .account-item:focus-visible {
      outline: 2px solid #a7c9f1;
      outline-offset: 1px;
    }
    .account-trigger:active {
      transform: scale(0.97);
    }
    .account-avatar {
      display: grid;
      place-items: center;
      width: 28px;
      height: 28px;
      flex-shrink: 0;
      border-radius: 999px;
      background: #e3e2de;
      color: #37352f;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0;
      line-height: 1;
    }
    .account-copy {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .account-name,
    .account-email {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .account-name {
      font-size: 14px;
      font-weight: 600;
      line-height: 18px;
    }
    .account-email {
      color: #615e59;
      font-size: 12px;
      font-weight: 400;
      line-height: 16px;
    }
    .account-menu {
      position: absolute;
      z-index: 40;
      left: 0;
      right: 0;
      bottom: calc(100% + 4px);
      display: flex;
      flex-direction: column;
      gap: 1px;
      padding: 4px;
      border-radius: 8px;
      background: #fff;
      box-shadow:
        0 4px 18px rgba(15, 15, 15, 0.12),
        0 0 0 1px rgba(15, 15, 15, 0.06);
    }
    .account-item {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      min-height: 32px;
      padding: 4px 8px;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: #37352f;
      font: inherit;
      font-size: 14px;
      font-weight: 500;
      line-height: 20px;
      text-align: left;
      text-decoration: none;
      cursor: pointer;
      transition: background-color 120ms ease;
    }
    .account-menu .account-item + .account-item {
      margin-top: 4px;
    }
    :host.is-avatar .account-menu {
      left: auto;
      right: 0;
      bottom: auto;
      top: calc(100% + 4px);
      width: 220px;
    }
    .account-item {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      min-height: 32px;
      padding: 4px 8px;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: #37352f;
      font: inherit;
      font-size: 14px;
      font-weight: 500;
      line-height: 20px;
      text-align: left;
      text-decoration: none;
      cursor: pointer;
      transition: background-color 120ms ease;
    }
    @media (hover: hover) and (pointer: fine) {
      .account-item:hover {
        background: rgba(55, 53, 47, 0.08);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .account-trigger:active {
        transform: none;
      }
    }
  `,
})
export class SidebarAccountComponent {
  private readonly auth = inject(AuthService);
  private readonly store = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly profileLink = input.required<string>();
  readonly variant = input<'row' | 'avatar'>('row');
  readonly open = signal(false);

  readonly email = computed(() => this.store.user()?.email ?? '');
  readonly name = computed(() => this.auth.displayName(this.store.user()));
  readonly showEmail = computed(() => {
    const email = this.email();
    return email.length > 0 && email !== this.name();
  });
  readonly initials = computed(() => {
    const name = this.name();
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  });

  constructor() {
    loadTranslocoScope(this.transloco, 'shell').subscribe();
  }

  logout(): void {
    this.open.set(false);
    this.auth.logout().subscribe({
      next: () => void this.router.navigateByUrl('/login'),
      error: () => void this.router.navigateByUrl('/login'),
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.open()) return;
    const target = event.target;
    if (target instanceof Node && this.host.nativeElement.contains(target)) return;
    this.open.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.open.set(false);
  }
}
