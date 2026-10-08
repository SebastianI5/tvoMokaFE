import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Avatar } from 'primeng/avatar';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Password } from 'primeng/password';
import { Select } from 'primeng/select';
import { Tag } from 'primeng/tag';
import { AuthService } from '../../../core/auth/auth.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { loadTranslocoScope, translateInScope } from '../../../core/i18n/transloco-scope';
import { TvoToastService } from '../../../core/ui/toast.service';
import { TvoConfirmService } from '../../../core/ui/confirm.service';

@Component({
  selector: 'app-profile-page',
  standalone: true,
  imports: [FormsModule, TranslocoDirective, Avatar, Button, InputText, Password, Select, Tag],
  template: `
    <section class="page" *transloco="let t; scope: 'shell'; prefix: 'shell'">
      <header class="page-header">
        <h1>{{ t('profile.title') }}</h1>
        <p>{{ t('profile.description') }}</p>
      </header>

      <div class="layout">
        <aside class="identity">
          <p-avatar [label]="initials()" shape="circle" size="xlarge" styleClass="avatar" />
          <div class="identity-text">
            <h2>{{ displayName() }}</h2>
            <p class="email">{{ email }}</p>
            <div class="meta">
              <p-tag [value]="statusLabel(t)" [severity]="statusSeverity()" />
              @if (emailVerified) {
                <p-tag [value]="t('profile.emailVerified')" severity="success" />
              } @else {
                <p-tag [value]="t('profile.emailUnverified')" severity="warn" />
              }
            </div>
            <div class="roles">
              @for (role of roles; track role) {
                <p-tag [value]="role" severity="info" />
              }
            </div>
          </div>
        </aside>

        <div class="panels">
          <form class="panel" (ngSubmit)="save(t)">
            <h3>{{ t('profile.detailsTitle') }}</h3>
            <p class="panel-desc">{{ t('profile.detailsDescription') }}</p>

            <label>
              <span>{{ t('profile.email') }}</span>
              <input pInputText [value]="email" disabled />
            </label>

            <label>
              <span>{{ t('profile.firstName') }}</span>
              <input
                pInputText
                [(ngModel)]="firstName"
                name="firstName"
                autocomplete="given-name"
              />
            </label>

            <label>
              <span>{{ t('profile.lastName') }}</span>
              <input pInputText [(ngModel)]="lastName" name="lastName" autocomplete="family-name" />
            </label>

            <label>
              <span>{{ t('profile.locale') }}</span>
              <p-select
                [(ngModel)]="locale"
                name="locale"
                [options]="locales()"
                optionLabel="label"
                optionValue="value"
              />
            </label>

            <p-button
              type="submit"
              [label]="t('profile.save')"
              [loading]="saving()"
              [disabled]="!dirty()"
            />
          </form>

          <form class="panel" (ngSubmit)="changePassword(t)">
            <h3>{{ t('profile.securityTitle') }}</h3>
            <p class="panel-desc">{{ t('profile.securityDescription') }}</p>

            <label>
              <span>{{ t('profile.currentPassword') }}</span>
              <p-password
                [(ngModel)]="currentPassword"
                name="currentPassword"
                [feedback]="false"
                [toggleMask]="true"
                autocomplete="current-password"
                styleClass="w-full"
                inputStyleClass="w-full"
              />
            </label>

            <label>
              <span>{{ t('profile.newPassword') }}</span>
              <p-password
                [(ngModel)]="newPassword"
                name="newPassword"
                [feedback]="false"
                [toggleMask]="true"
                autocomplete="new-password"
                styleClass="w-full"
                inputStyleClass="w-full"
              />
              <small>{{ t('profile.passwordHint') }}</small>
            </label>

            <p-button
              type="submit"
              [label]="t('profile.changePassword')"
              [loading]="changingPassword()"
              [disabled]="!currentPassword || !newPassword"
            />
          </form>

          <div class="panel panel-danger">
            <h3>{{ t('profile.dangerTitle') }}</h3>
            <p class="panel-desc">{{ t('profile.dangerDescription') }}</p>
            <p-button
              [label]="t('profile.deleteAccount')"
              severity="danger"
              [outlined]="true"
              [loading]="deleting()"
              [disabled]="deletionRequested()"
              (onClick)="requestDeletion(t)"
            />
          </div>
        </div>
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
    .layout {
      display: grid;
      gap: 1.25rem;
      grid-template-columns: minmax(14rem, 18rem) minmax(0, 1fr);
      align-items: start;
    }
    @media (max-width: 800px) {
      .layout {
        grid-template-columns: 1fr;
      }
    }
    .identity {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      padding: 1.25rem;
      border: 1px solid var(--p-surface-200);
      border-radius: 0.75rem;
      background: var(--p-surface-0);
    }
    :host ::ng-deep .avatar {
      width: 4.5rem !important;
      height: 4.5rem !important;
      font-size: 1.35rem !important;
    }
    .identity-text h2 {
      margin: 0 0 0.25rem;
      font-size: 1.15rem;
    }
    .email {
      margin: 0 0 0.75rem;
      color: var(--p-text-muted-color);
      font-size: 0.9rem;
      word-break: break-all;
    }
    .meta,
    .roles {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
    }
    .roles {
      margin-top: 0.65rem;
    }
    .panels {
      display: grid;
      gap: 1rem;
    }
    .panel {
      display: grid;
      gap: 0.75rem;
      padding: 1.25rem;
      border: 1px solid var(--p-surface-200);
      border-radius: 0.75rem;
      background: var(--p-surface-0);
      max-width: 32rem;
    }
    .panel h3 {
      margin: 0;
      font-size: 1rem;
    }
    .panel-desc {
      margin: 0;
      color: var(--p-text-muted-color);
      font-size: 0.875rem;
      line-height: 1.45;
    }
    .panel label {
      display: grid;
      gap: 0.35rem;
    }
    .panel label span {
      font-size: 0.875rem;
      font-weight: 600;
    }
    .panel label small {
      color: var(--p-text-muted-color);
      font-size: 0.75rem;
    }
    .panel-danger {
      border-color: color-mix(in srgb, var(--p-red-500) 35%, var(--p-surface-200));
    }
    :host ::ng-deep .p-inputtext,
    :host ::ng-deep .p-select,
    :host ::ng-deep .p-password,
    :host ::ng-deep .p-password-input,
    :host ::ng-deep .w-full {
      width: 100%;
    }
  `,
})
export class ProfilePageComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly store = inject(AuthStore);
  private readonly transloco = inject(TranslocoService);
  private readonly toast = inject(TvoToastService);
  private readonly confirm = inject(TvoConfirmService);

  readonly saving = signal(false);
  readonly changingPassword = signal(false);
  readonly deleting = signal(false);
  /** Keeps the danger button disabled once the request went through. */
  readonly deletionRequested = signal(false);
  readonly locales = signal<Array<{ label: string; value: string }>>([]);

  email = '';
  firstName = '';
  lastName = '';
  locale = 'en';
  status = '';
  emailVerified = false;
  roles: string[] = [];
  currentPassword = '';
  newPassword = '';

  private snapshot = { firstName: '', lastName: '', locale: 'en' };

  ngOnInit(): void {
    loadTranslocoScope(this.transloco, 'shell').subscribe(() => {
      this.locales.set([
        {
          label: translateInScope(this.transloco, 'shell', 'profile.localeEn'),
          value: 'en',
        },
        {
          label: translateInScope(this.transloco, 'shell', 'profile.localeIt'),
          value: 'it',
        },
      ]);
      this.hydrateFromStore();
      this.auth.me().subscribe({
        next: () => this.hydrateFromStore(),
        error: (err: unknown) =>
          this.toast.error(
            translateInScope(this.transloco, 'admin', 'toast.loadFailed'),
            err,
            translateInScope(this.transloco, 'shell', 'profile.loadError'),
          ),
      });
    });
  }

  displayName(): string {
    return this.auth.displayName(this.store.user());
  }

  initials(): string {
    const name = this.displayName();
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }

  dirty(): boolean {
    return (
      this.firstName !== this.snapshot.firstName ||
      this.lastName !== this.snapshot.lastName ||
      this.locale !== this.snapshot.locale
    );
  }

  statusLabel(t: (key: string) => string): string {
    switch (this.status) {
      case 'ACTIVE':
        return t('profile.statusActive');
      case 'DISABLED':
        return t('profile.statusDisabled');
      case 'PENDING_VERIFICATION':
        return t('profile.statusPendingVerification');
      case 'PENDING_DELETION':
        return t('profile.statusPendingDeletion');
      default:
        return this.status || '—';
    }
  }

  statusSeverity(): 'success' | 'danger' | 'warn' | 'info' | 'secondary' {
    switch (this.status) {
      case 'ACTIVE':
        return 'success';
      case 'DISABLED':
        return 'danger';
      case 'PENDING_DELETION':
        return 'warn';
      case 'PENDING_VERIFICATION':
        return 'info';
      default:
        return 'secondary';
    }
  }

  // `t` comes from the template's transloco context and is kept in the
  // signature so the call sites need not change; the body no longer uses it.
  save(_t: (key: string) => string): void {
    if (!this.dirty()) return;
    this.saving.set(true);
    this.auth
      .updateProfile({
        firstName: this.firstName.trim() || undefined,
        lastName: this.lastName.trim() || undefined,
        locale: this.locale,
      })
      .subscribe({
        next: () => {
          this.hydrateFromStore();
          this.toast.success(translateInScope(this.transloco, 'admin', 'toast.profileSaved'));
        },
        error: (err: unknown) =>
          this.toast.error(
            translateInScope(this.transloco, 'admin', 'toast.profileSaveFailed'),
            err,
            translateInScope(this.transloco, 'shell', 'profile.saveError'),
          ),
        complete: () => this.saving.set(false),
      });
  }

  changePassword(_t: (key: string) => string): void {
    if (!this.currentPassword || !this.newPassword) return;
    this.changingPassword.set(true);
    this.auth.changePassword(this.currentPassword, this.newPassword).subscribe({
      next: (res) => {
        this.toast.success(
          translateInScope(this.transloco, 'admin', 'toast.passwordChanged'),
          res.message || undefined,
        );
        this.currentPassword = '';
        this.newPassword = '';
      },
      error: (err: unknown) =>
        this.toast.error(
          translateInScope(this.transloco, 'admin', 'toast.passwordChangeFailed'),
          err,
          translateInScope(this.transloco, 'shell', 'profile.passwordError'),
        ),
      complete: () => this.changingPassword.set(false),
    });
  }

  requestDeletion(t: (key: string) => string): void {
    void this.confirm
      .ask({
        title: t('profile.deleteTitle'),
        message: t('profile.deleteConfirmBody'),
        confirmLabel: t('profile.deleteConfirm'),
        cancelLabel: t('profile.cancel'),
        tone: 'danger',
      })
      .then((accepted) => {
        if (accepted) this.sendDeletionRequest(t);
      });
  }

  private sendDeletionRequest(t: (key: string) => string): void {
    this.deleting.set(true);
    this.auth.requestAccountDeletion().subscribe({
      next: (res) => {
        this.deletionRequested.set(true);
        this.toast.success(
          translateInScope(this.transloco, 'admin', 'toast.deletionRequested'),
          res.message || t('profile.deleteSent'),
        );
      },
      error: (err: unknown) =>
        this.toast.error(
          translateInScope(this.transloco, 'admin', 'toast.deletionFailed'),
          err,
          translateInScope(this.transloco, 'shell', 'profile.deleteError'),
        ),
      complete: () => this.deleting.set(false),
    });
  }

  private hydrateFromStore(): void {
    const user = this.store.user();
    if (!user) return;
    this.email = user.email;
    this.firstName = user.firstName ?? '';
    this.lastName = user.lastName ?? '';
    this.locale = user.locale === 'it' ? 'it' : 'en';
    this.status = user.status;
    this.emailVerified = user.emailVerified;
    this.roles = [...(user.roles ?? [])];
    this.snapshot = {
      firstName: this.firstName,
      lastName: this.lastName,
      locale: this.locale,
    };
  }
}
