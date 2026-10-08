import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { MenuItem } from 'primeng/api';
import { Button } from 'primeng/button';
import { Checkbox } from 'primeng/checkbox';
import { Dialog } from 'primeng/dialog';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { Menu } from 'primeng/menu';
import { Message } from 'primeng/message';
import { MultiSelect } from 'primeng/multiselect';
import { Password } from 'primeng/password';
import { Popover } from 'primeng/popover';
import { Select } from 'primeng/select';
import { SortIcon, TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { AdminApiService, RoleDto } from '../../../core/admin/admin-api.service';
import { AuthUser } from '../../../core/auth/auth.models';
import { AuthStore } from '../../../core/auth/auth.store';
import { PERMISSIONS } from '../../../core/auth/permissions.catalog';
import { loadTranslocoScope, translateInScope } from '../../../core/i18n/transloco-scope';
import { TableState, fromUrlParams, offsetFromPage, toUrlParams } from '../../../core/table';
import { TvoConfirmService } from '../../../core/ui/confirm.service';
import { TvoToastService } from '../../../core/ui/toast.service';

const FILTER_KEYS = ['status', 'role'] as const;

@Component({
  selector: 'app-users-page',
  standalone: true,
  imports: [
    FormsModule,
    TranslocoDirective,
    TableModule,
    Button,
    Tag,
    Message,
    MultiSelect,
    Dialog,
    InputText,
    Password,
    Checkbox,
    Popover,
    Menu,
    Select,
    IconField,
    InputIcon,
    SortIcon,
  ],
  template: `
    <section class="page" *transloco="let t; scope: 'admin'; prefix: 'admin'">
      <header class="page-header">
        <div>
          <h1>{{ t('users.title') }}</h1>
          <p>{{ t('users.description') }}</p>
        </div>
        @if (canWrite()) {
          <p-button [label]="t('users.create')" icon="pi pi-user-plus" (onClick)="openCreate()" />
        }
      </header>

      @if (!canWrite() && !canManageRoles()) {
        <p-message severity="info" styleClass="w-full mb-3" [closable]="false">
          {{ t('users.readOnlyHint') }}
        </p-message>
      }

      <div class="filters">
        <p-iconfield class="filter-search">
          <p-inputicon class="pi pi-search" />
          <input
            pInputText
            type="search"
            [ngModel]="searchTerm()"
            (ngModelChange)="onSearch($event)"
            [placeholder]="t('users.searchPlaceholder')"
            [attr.aria-label]="t('users.searchPlaceholder')"
          />
        </p-iconfield>

        <p-select
          [options]="statusFilterOptions(t)"
          [ngModel]="statusFilter()"
          (ngModelChange)="onStatus($event)"
          optionLabel="label"
          optionValue="value"
          [showClear]="true"
          [placeholder]="t('users.status')"
          [attr.aria-label]="t('users.status')"
          styleClass="filter-select"
        />

        <p-select
          [options]="roleOptions()"
          [ngModel]="roleFilter()"
          (ngModelChange)="onRole($event)"
          optionLabel="label"
          optionValue="value"
          [showClear]="true"
          [placeholder]="t('users.roles')"
          [attr.aria-label]="t('users.roles')"
          styleClass="filter-select"
        />

        @if (hasActiveFilters()) {
          <p-button
            [label]="t('users.clearFilters')"
            icon="pi pi-filter-slash"
            severity="secondary"
            [text]="true"
            (onClick)="clearFilters()"
          />
        }
      </div>

      <p-table
        [value]="table.rows()"
        [loading]="table.loading()"
        [rowHover]="true"
        [lazy]="true"
        (onLazyLoad)="table.onLazyLoad($event)"
        [paginator]="true"
        [rows]="table.meta().limit"
        [first]="first()"
        [totalRecords]="table.meta().total"
        [rowsPerPageOptions]="[10, 25, 50, 100]"
        [showCurrentPageReport]="true"
        [currentPageReportTemplate]="t('table.pageReport')"
        dataKey="id"
      >
        <ng-template #header>
          <tr>
            <th pSortableColumn="email">
              {{ t('users.email') }}
              <p-sort-icon field="email" />
            </th>
            <th pSortableColumn="lastName">
              {{ t('users.name') }}
              <p-sort-icon field="lastName" />
            </th>
            <th pSortableColumn="status">
              {{ t('users.status') }}
              <p-sort-icon field="status" />
            </th>
            <th>{{ t('users.roles') }}</th>
            @if (showActions()) {
              <th class="col-actions">{{ t('users.actions') }}</th>
            }
          </tr>
        </ng-template>
        <ng-template #body let-user>
          <tr>
            <td>{{ user.email }}</td>
            <td>{{ displayName(user) }}</td>
            <td>
              <p-tag
                [value]="statusLabel(user.status, t)"
                [severity]="statusSeverity(user.status)"
              />
            </td>
            <td>
              <div class="cell-tags">
                @for (role of user.roles ?? []; track role) {
                  <p-tag [value]="role" severity="secondary" />
                } @empty {
                  —
                }
              </div>
            </td>
            @if (showActions()) {
              <td class="col-actions">
                @if (hasRowActions(user)) {
                  <p-button
                    icon="pi pi-ellipsis-v"
                    [rounded]="true"
                    [text]="true"
                    severity="secondary"
                    (onClick)="openActions($event, user, actions, t)"
                    [ariaLabel]="t('users.actions')"
                  />
                }
              </td>
            }
          </tr>
        </ng-template>
        <ng-template #emptymessage>
          <tr>
            <td [attr.colspan]="emptyColspan()" class="empty-cell">
              {{ hasActiveFilters() ? t('table.noResults') : t('users.empty') }}
            </td>
          </tr>
        </ng-template>
      </p-table>

      <p-popover #actions appendTo="body" styleClass="row-actions">
        @if (actionUser(); as user) {
          @if (canManageRoles()) {
            <div class="popover-field">
              <label for="user-roles">{{ t('users.roles') }}</label>
              <p-multiselect
                inputId="user-roles"
                [options]="roleOptions()"
                [(ngModel)]="roleDraft[user.id]"
                [ngModelOptions]="{ standalone: true }"
                optionLabel="label"
                optionValue="value"
                [placeholder]="t('users.assignRoles')"
                display="chip"
              />
            </div>
          }
          <p-menu [model]="actionItems()" />
        }
      </p-popover>

      <p-dialog
        [header]="t('users.createTitle')"
        [(visible)]="createVisible"
        [modal]="true"
        [style]="{ width: 'min(28rem, 95vw)' }"
        [draggable]="false"
        [dismissableMask]="true"
        styleClass="tvo-dialog"
      >
        <div class="create-form">
          <label for="cu-email">{{ t('users.email') }}</label>
          <input pInputText id="cu-email" type="email" [(ngModel)]="draft.email" />

          <label for="cu-password">{{ t('users.password') }}</label>
          <p-password
            inputId="cu-password"
            [(ngModel)]="draft.password"
            [feedback]="false"
            [toggleMask]="true"
            styleClass="w-full"
            inputStyleClass="w-full"
          />
          <small>{{ t('users.passwordHint') }}</small>

          <label for="cu-first">{{ t('users.firstName') }}</label>
          <input pInputText id="cu-first" [(ngModel)]="draft.firstName" />

          <label for="cu-last">{{ t('users.lastName') }}</label>
          <input pInputText id="cu-last" [(ngModel)]="draft.lastName" />

          @if (canManageRoles()) {
            <label for="cu-roles">{{ t('users.roles') }}</label>
            <p-multiselect
              inputId="cu-roles"
              [options]="creatableRoleOptions()"
              [(ngModel)]="draft.roleCodes"
              optionLabel="label"
              optionValue="value"
              [placeholder]="t('users.assignRoles')"
              display="chip"
              styleClass="w-full"
            />
          }

          <div class="activate-row">
            <p-checkbox inputId="cu-activate" [(ngModel)]="draft.activate" [binary]="true" />
            <label for="cu-activate">{{ t('users.activateNow') }}</label>
          </div>
        </div>
        <ng-template #footer>
          <p-button [label]="t('users.cancel')" [text]="true" (onClick)="createVisible = false" />
          <p-button
            [label]="t('users.createSubmit')"
            [loading]="creating()"
            (onClick)="submitCreate(t)"
          />
        </ng-template>
      </p-dialog>
    </section>
  `,
  styles: `
    .page-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 1.25rem;
    }
    .page-header h1 {
      margin: 0 0 0.35rem;
    }
    .page-header p {
      margin: 0;
      color: var(--p-text-muted-color);
    }
    .filters {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem;
      margin-bottom: 1rem;
    }
    .filter-search {
      flex: 1 1 20rem;
      max-width: 28rem;
    }
    .filter-search input {
      width: 100%;
    }
    :host ::ng-deep .filter-select {
      min-width: 12rem;
    }
    .empty-cell {
      text-align: center;
      padding: 2rem 1rem;
      color: var(--p-text-muted-color);
    }
    .cell-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
    }
    .col-actions {
      width: 4.5rem;
      text-align: end;
    }
    .create-form {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }
    .create-form label {
      font-size: 0.875rem;
      font-weight: 600;
      margin-top: 0.4rem;
    }
    .create-form small {
      color: var(--p-text-muted-color);
      font-size: 0.75rem;
    }
    .activate-row {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-top: 0.75rem;
    }
    .activate-row label {
      margin: 0;
      font-weight: 500;
    }
    :host ::ng-deep .w-full,
    :host ::ng-deep .p-password,
    :host ::ng-deep .p-password-input {
      width: 100%;
    }
  `,
})
export class UsersPageComponent implements OnInit, OnDestroy {
  private readonly api = inject(AdminApiService);
  private readonly transloco = inject(TranslocoService);
  private readonly confirm = inject(TvoConfirmService);
  private readonly toast = inject(TvoToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly store = inject(AuthStore);

  readonly roleOptions = signal<Array<{ label: string; value: string }>>([]);
  readonly creating = signal(false);
  roleDraft: Record<string, string[]> = {};

  createVisible = false;
  draft = this.emptyDraft();
  readonly actionUser = signal<AuthUser | null>(null);
  readonly actionItems = signal<MenuItem[]>([]);
  private actionsPanel: Popover | null = null;

  readonly table = new TableState<AuthUser>({
    fetch: (query) => this.api.listUsers(query),
    initial: fromUrlParams((key) => this.route.snapshot.queryParamMap.get(key), FILTER_KEYS),
    onError: (err: unknown) =>
      this.toast.error(
        translateInScope(this.transloco, 'admin', 'toast.loadFailed'),
        err,
        translateInScope(this.transloco, 'admin', 'users.loadError'),
      ),
    onQueryChange: (query) => {
      for (const user of this.table.rows()) {
        this.roleDraft[user.id] = [...(user.roles ?? [])];
      }
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: toUrlParams(query),
        replaceUrl: true,
      });
    },
  });

  ngOnInit(): void {
    loadTranslocoScope(this.transloco, 'admin').subscribe(() => this.load());
  }

  ngOnDestroy(): void {
    this.table.destroy();
  }

  /** Row offset PrimeNG's paginator expects for the current page. */
  first(): number {
    const meta = this.table.meta();
    return offsetFromPage(meta.page, meta.limit);
  }

  searchTerm(): string {
    return this.table.query().search ?? '';
  }

  statusFilter(): string | null {
    return (this.table.query().filters['status'] as string) ?? null;
  }

  roleFilter(): string | null {
    return (this.table.query().filters['role'] as string) ?? null;
  }

  statusFilterOptions(t: (key: string) => string): Array<{ label: string; value: string }> {
    return ['ACTIVE', 'PENDING_VERIFICATION', 'DISABLED', 'PENDING_DELETION'].map((status) => ({
      label: this.statusLabel(status, t),
      value: status,
    }));
  }

  hasActiveFilters(): boolean {
    const query = this.table.query();
    return Boolean(
      query.search ||
      Object.values(query.filters).some((v) => v !== null && v !== undefined && v !== ''),
    );
  }

  onSearch(term: string): void {
    this.table.search(term);
  }

  onStatus(status: string | null): void {
    this.table.setFilter('status', status);
  }

  onRole(role: string | null): void {
    this.table.setFilter('role', role);
  }

  clearFilters(): void {
    this.table.clearFilters();
  }

  emptyColspan(): number {
    return this.showActions() ? 5 : 4;
  }

  showActions(): boolean {
    return this.canWrite() || this.canManageRoles();
  }

  hasRowActions(user: AuthUser): boolean {
    return this.canManageRoles() || (this.canWrite() && this.canActOn(user));
  }

  openActions(event: Event, user: AuthUser, panel: Popover, t: (key: string) => string): void {
    this.actionsPanel = panel;
    this.actionUser.set(user);
    this.actionItems.set(this.buildActionItems(user, t, panel));
    panel.toggle(event);
  }

  canWrite(): boolean {
    return this.store.hasPermission(PERMISSIONS.USERS_WRITE);
  }

  canManageRoles(): boolean {
    return this.store.hasPermission(PERMISSIONS.ROLES_MANAGE);
  }

  canActOn(user: AuthUser): boolean {
    return user.id !== this.store.user()?.id && user.status !== 'PENDING_DELETION';
  }

  creatableRoleOptions(): Array<{ label: string; value: string }> {
    return this.roleOptions().filter((r) => r.value !== 'OWNER');
  }

  displayName(user: AuthUser): string {
    return [user.firstName, user.lastName].filter(Boolean).join(' ') || '—';
  }

  statusLabel(status: string, t: (key: string) => string): string {
    switch (status) {
      case 'ACTIVE':
        return t('users.statusActive');
      case 'DISABLED':
        return t('users.statusDisabled');
      case 'PENDING_DELETION':
        return t('users.statusPendingDeletion');
      case 'PENDING_VERIFICATION':
        return t('users.statusPendingVerification');
      default:
        return status;
    }
  }

  statusSeverity(status: string): 'success' | 'danger' | 'warn' | 'secondary' | 'info' {
    switch (status) {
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

  openCreate(): void {
    this.draft = this.emptyDraft();
    this.createVisible = true;
  }

  submitCreate(t: (key: string) => string): void {
    const email = this.draft.email.trim();
    const password = this.draft.password;
    if (!email || !password) {
      this.toast.warn(t('users.createValidation'));
      return;
    }
    this.creating.set(true);
    this.api
      .createUser({
        email,
        password,
        firstName: this.draft.firstName.trim() || undefined,
        lastName: this.draft.lastName.trim() || undefined,
        roleCodes: this.draft.roleCodes.length ? this.draft.roleCodes : undefined,
        activate: this.draft.activate,
      })
      .subscribe({
        next: (created) => {
          this.roleDraft[created.id] = [...(created.roles ?? [])];
          this.createVisible = false;
          this.toast.success(translateInScope(this.transloco, 'admin', 'toast.userCreated'));
          this.creating.set(false);
          this.refreshAfterMutation();
        },
        error: (err: unknown) => {
          this.toast.error(
            translateInScope(this.transloco, 'admin', 'toast.userCreateFailed'),
            err,
            translateInScope(this.transloco, 'admin', 'users.createError'),
          );
          this.creating.set(false);
        },
      });
  }

  activate(user: AuthUser): void {
    this.api.activateUser(user.id).subscribe({
      next: () => this.refreshAfterMutation(),
      error: (err: unknown) =>
        this.toast.error(
          translateInScope(this.transloco, 'admin', 'toast.userUpdateFailed'),
          err,
          translateInScope(this.transloco, 'admin', 'users.updateError'),
        ),
    });
  }

  setStatus(user: AuthUser, status: 'ACTIVE' | 'DISABLED'): void {
    if (status !== 'DISABLED') {
      this.applyStatus(user, status);
      return;
    }

    void this.confirm
      .ask({
        title: translateInScope(this.transloco, 'admin', 'users.disableTitle'),
        message: translateInScope(this.transloco, 'admin', 'users.disableBody', {
          email: user.email,
        }),
        confirmLabel: translateInScope(this.transloco, 'admin', 'users.disable'),
        cancelLabel: translateInScope(this.transloco, 'admin', 'users.cancel'),
        tone: 'danger',
      })
      .then((accepted) => {
        if (accepted) this.applyStatus(user, status);
      });
  }

  private applyStatus(user: AuthUser, status: 'ACTIVE' | 'DISABLED'): void {
    this.api.setUserStatus(user.id, status).subscribe({
      next: () => this.refreshAfterMutation(),
      error: (err: unknown) =>
        this.toast.error(
          translateInScope(this.transloco, 'admin', 'toast.userUpdateFailed'),
          err,
          translateInScope(this.transloco, 'admin', 'users.updateError'),
        ),
    });
  }

  saveRoles(user: AuthUser): void {
    const codes = this.roleDraft[user.id] ?? [];
    this.api.assignRoles(user.id, codes).subscribe({
      next: (updated) => {
        this.roleDraft[user.id] = [...(updated.roles ?? [])];
        this.actionsPanel?.hide();
        this.refreshAfterMutation();
      },
      error: (err: unknown) =>
        this.toast.error(
          translateInScope(this.transloco, 'admin', 'toast.rolesSaveFailed'),
          err,
          translateInScope(this.transloco, 'admin', 'users.rolesError'),
        ),
    });
  }

  private buildActionItems(user: AuthUser, t: (key: string) => string, panel: Popover): MenuItem[] {
    const items: MenuItem[] = [];
    const close = () => panel.hide();

    if (this.canManageRoles()) {
      items.push({
        label: t('users.saveRoles'),
        icon: 'pi pi-save',
        command: () => this.saveRoles(user),
      });
    }

    if (!this.canWrite() || !this.canActOn(user)) {
      return items;
    }

    if (items.length) {
      items.push({ separator: true });
    }

    if (user.status === 'PENDING_VERIFICATION') {
      items.push({
        label: t('users.activate'),
        icon: 'pi pi-verified',
        command: () => {
          close();
          this.activate(user);
        },
      });
    }

    if (user.status === 'DISABLED') {
      items.push({
        label: t('users.enable'),
        icon: 'pi pi-check',
        command: () => {
          close();
          this.setStatus(user, 'ACTIVE');
        },
      });
    } else if (user.status === 'ACTIVE' || user.status === 'PENDING_VERIFICATION') {
      items.push({
        label: t('users.disable'),
        icon: 'pi pi-ban',
        styleClass: 'is-danger',
        command: () => {
          close();
          this.setStatus(user, 'DISABLED');
        },
      });
    }

    return items;
  }

  /**
   * Refetches the current page after a mutation.
   *
   * Patching the row in place would be wrong under server-side pagination: a
   * status change can move the user out of the active filter, and the total
   * would go stale. The role draft is refreshed by `onQueryChange`.
   */
  private refreshAfterMutation(): void {
    this.table.reload();
  }

  private emptyDraft() {
    return {
      email: '',
      password: '',
      firstName: '',
      lastName: '',
      roleCodes: ['MEMBER'] as string[],
      activate: true,
    };
  }

  private load(): void {
    // The user list itself is fetched by `table`: p-table fires onLazyLoad on
    // init, so triggering it here too would duplicate the first request.
    this.api.listRoles().subscribe({
      next: (roles: RoleDto[]) =>
        this.roleOptions.set(roles.map((r) => ({ label: r.code, value: r.code }))),
      error: () => {
        // Without the role list the filter and role editor stay empty; the
        // user table is unaffected, so this is not surfaced as a page error.
        this.roleOptions.set([]);
      },
    });
  }
}
