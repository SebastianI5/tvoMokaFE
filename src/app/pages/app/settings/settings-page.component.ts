import { Component, DestroyRef, PLATFORM_ID, afterNextRender, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { catchError, map, of, switchMap, throwError } from 'rxjs';
import { Button } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { AdminApiService } from '../../../core/admin/admin-api.service';
import { AuthStore } from '../../../core/auth/auth.store';
import { HasPermissionDirective } from '../../../core/auth/has-permission.directive';
import { PERMISSIONS } from '../../../core/auth/permissions.catalog';
import { AuthService } from '../../../core/auth/auth.service';
import { loadTranslocoScope, translateInScope } from '../../../core/i18n/transloco-scope';
import { TvoToastService } from '../../../core/ui/toast.service';
import { WorkspaceStore } from '../../../core/workspace/workspace.store';

@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [FormsModule, TranslocoDirective, InputText, Select, Button, HasPermissionDirective],
  template: `
    <section class="page" *transloco="let t; scope: 'admin'; prefix: 'admin'">
      <header class="page-header">
        <h1>{{ t('settings.title') }}</h1>
        <p>{{ t('settings.description') }}</p>
      </header>

      <form class="panel" (ngSubmit)="save()">
        <label>
          <span>{{ t('settings.orgName') }}</span>
          <input
            pInputText
            [ngModel]="name()"
            (ngModelChange)="name.set($event)"
            name="name"
            [disabled]="!canWrite() || loading()"
          />
          <small>{{ t('settings.orgHint') }}</small>
        </label>
        <!-- An explicit for/inputId rather than relying on the wrapping alone:
             the control sits inside a conditional block, which the
             accessibility rule cannot see into, and the explicit association is
             what a screen reader follows either way. -->
        <label for="settings-locale">
          <span>{{ t('settings.locale') }}</span>
          @if (selectReady()) {
            <p-select
              inputId="settings-locale"
              [ngModel]="defaultLocale()"
              (ngModelChange)="defaultLocale.set($event)"
              name="defaultLocale"
              [options]="locales()"
              optionLabel="label"
              optionValue="value"
              [disabled]="!canWrite()"
            />
          } @else {
            <input
              pInputText
              id="settings-locale"
              [value]="defaultLocale()"
              disabled
            />
          }
          <small>{{ t('settings.localeHint') }}</small>
        </label>
        <p-button
          *appHasPermission="writePerm"
          type="submit"
          [label]="t('settings.save')"
          [loading]="saving()"
          [disabled]="loading()"
        />
      </form>
    </section>
  `,
  styles: `
    .page-header {
      margin-bottom: 1.25rem;
    }
    .page-header h1 {
      margin: 0 0 0.35rem;
    }
    .page-header p {
      margin: 0;
      color: var(--p-text-muted-color);
    }
    .panel {
      display: grid;
      gap: 1rem;
      max-width: 28rem;
      padding: 1.25rem;
      border: 1px solid var(--p-surface-200);
      border-radius: 12px;
      background: var(--p-surface-0);
    }
    label {
      display: grid;
      gap: 0.35rem;
    }
    label small {
      color: var(--p-text-muted-color);
      font-size: 0.8125rem;
      font-weight: 400;
      line-height: 1.45;
    }
  `,
})
export class SettingsPageComponent {
  private readonly api = inject(AdminApiService);
  private readonly auth = inject(AuthService);
  private readonly store = inject(AuthStore);
  private readonly transloco = inject(TranslocoService);
  private readonly workspace = inject(WorkspaceStore);
  private readonly toast = inject(TvoToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);

  readonly writePerm = PERMISSIONS.SETTINGS_WRITE;
  readonly saving = signal(false);
  readonly loading = signal(true);
  readonly selectReady = signal(false);

  readonly name = signal('');
  readonly defaultLocale = signal<'en' | 'it'>('en');
  readonly locales = signal<Array<{ label: string; value: 'en' | 'it' }>>([]);

  constructor() {
    if (!isPlatformBrowser(this.platformId)) {
      this.loading.set(false);
      return;
    }

    afterNextRender(() => this.initInBrowser());
  }

  private initInBrowser(): void {
    this.seedFromWorkspace();
    this.refreshLocales();

    this.transloco.langChanges$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.refreshLocales());

    loadTranslocoScope(this.transloco, 'admin')
      .pipe(
        switchMap(() => this.waitForAuthenticatedSession()),
        switchMap(() => this.fetchSettingsWithRetry()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (settings) => {
          this.applySettings(settings);
          this.refreshLocales();
          this.loading.set(false);
          this.selectReady.set(true);
        },
        error: (err: unknown) => {
          this.loading.set(false);
          this.selectReady.set(this.locales().length > 0);
          this.toast.error(
            translateInScope(this.transloco, 'admin', 'toast.loadFailed'),
            err,
            translateInScope(this.transloco, 'admin', 'settings.loadError'),
          );
        },
      });
  }

  private seedFromWorkspace(): void {
    const wsName = this.workspace.name().trim();
    if (wsName) {
      this.name.set(wsName);
    }
    const wsLocale = this.auth.normalizeLocale(this.workspace.locale());
    this.defaultLocale.set(wsLocale);
  }

  private waitForAuthenticatedSession() {
    if (this.store.bootstrapped()) {
      return this.store.isAuthenticated()
        ? of(true)
        : throwError(() => new Error('unauthenticated'));
    }

    return this.auth.initializeSession().pipe(
      map((user) => {
        if (!user) throw new Error('unauthenticated');
        return true;
      }),
    );
  }

  private fetchSettingsWithRetry() {
    return this.api.getSettings().pipe(catchError(() => this.api.getSettings()));
  }

  private applySettings(settings: { name: string; defaultLocale: string }): void {
    this.name.set(settings.name?.trim() ?? '');
    this.defaultLocale.set(this.auth.normalizeLocale(settings.defaultLocale));
  }

  private refreshLocales(): void {
    this.locales.set([
      {
        label: translateInScope(this.transloco, 'admin', 'settings.localeEn'),
        value: 'en',
      },
      {
        label: translateInScope(this.transloco, 'admin', 'settings.localeIt'),
        value: 'it',
      },
    ]);
  }

  canWrite(): boolean {
    return this.store.hasPermission(PERMISSIONS.SETTINGS_WRITE);
  }

  save(): void {
    if (!this.canWrite()) return;
    this.saving.set(true);
    const locale = this.defaultLocale();
    this.api
      .updateSettings({ name: this.name().trim(), defaultLocale: locale })
      .pipe(
        switchMap((settings) =>
          this.auth.updateProfile({ locale: settings.defaultLocale }).pipe(map(() => settings)),
        ),
      )
      .subscribe({
        next: (settings) => {
          this.applySettings(settings);
          this.workspace.apply(settings);
          this.toast.success(translateInScope(this.transloco, 'admin', 'toast.settingsSaved'));
        },
        error: (err: unknown) =>
          this.toast.error(
            translateInScope(this.transloco, 'admin', 'toast.settingsSaveFailed'),
            err,
            translateInScope(this.transloco, 'admin', 'settings.saveError'),
          ),
        complete: () => this.saving.set(false),
      });
  }
}
