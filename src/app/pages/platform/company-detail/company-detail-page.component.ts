import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import {
  FormsModule,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { MenuItem } from 'primeng/api';
import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';
import { Menu } from 'primeng/menu';
import { MultiSelect } from 'primeng/multiselect';
import { Popover } from 'primeng/popover';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import {
  CompanyDetail,
  CompanyUser,
  PlatformApiService,
} from '../../../core/platform/platform-api.service';
import { loadTranslocoScope } from '../../../core/i18n/transloco-scope';
import { TvoToastService } from '../../../core/ui/toast.service';
import { TvoConfirmService } from '../../../core/ui/confirm.service';

/**
 * Roles a platform operator may assign.
 *
 * OWNER and ROOT are absent deliberately, and the backend rejects them too:
 * ownership transfer has its own last-owner rules, and ROOT is never
 * assignable through an API.
 */
const ASSIGNABLE_ROLES = ['ADMIN', 'MEMBER', 'VIEWER'] as const;

/**
 * Read-only view of one tenant.
 *
 * Shows who belongs to the company and nothing the company owns: there is no
 * impersonation in this release, and a platform operator browsing customer
 * data would be exactly the capability that needs its own design.
 */
@Component({
  selector: 'platform-company-detail-page',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    TranslocoDirective,
    TableModule,
    Tag,
    Button,
    Dialog,
    InputText,
    Select,
    Popover,
    Menu,
    MultiSelect,
  ],
  template: `
    <section class="page" *transloco="let t; scope: 'platform'; prefix: 'platform'">
      <p-button
        icon="pi pi-arrow-left"
        [label]="t('detail.back')"
        severity="secondary"
        [text]="true"
        routerLink="/platform/companies"
      />

      @if (company(); as c) {
        <header class="page-header">
          <div>
            <h1>{{ c.name }}</h1>
            <p><code>{{ c.slug }}</code></p>
          </div>
          <p-tag
            [value]="t('status.' + c.status)"
            [severity]="c.status === 'ACTIVE' ? 'success' : 'danger'"
          />
        </header>

        <dl class="facts">
          <div>
            <dt>{{ t('detail.createdAt') }}</dt>
            <dd>{{ c.createdAt | date: 'medium' }}</dd>
          </div>
          <div>
            <dt>{{ t('detail.locale') }}</dt>
            <dd>{{ c.defaultLocale }}</dd>
          </div>
          <div>
            <dt>{{ t('detail.userCount') }}</dt>
            <dd>{{ c.users.length }}</dd>
          </div>
        </dl>

        <div class="section-head">
          <h2>{{ t('detail.users') }}</h2>
          <p-button
            icon="pi pi-user-plus"
            [label]="t('detail.addUser')"
            size="small"
            (onClick)="openCreateUser()"
          />
        </div>

        <p-table [value]="users()" [rowHover]="true" dataKey="id">
          <ng-template #header>
            <tr>
              <th>{{ t('detail.email') }}</th>
              <th>{{ t('detail.name') }}</th>
              <th>{{ t('detail.roles') }}</th>
              <th>{{ t('detail.userStatus') }}</th>
              <th>{{ t('detail.joined') }}</th>
              <th class="col-actions">{{ t('detail.actions') }}</th>
            </tr>
          </ng-template>
          <ng-template #body let-user>
            <tr>
              <td>{{ user.email }}</td>
              <td>{{ user.firstName }} {{ user.lastName }}</td>
              <td>
                @for (role of user.roles ?? []; track role) {
                  <p-tag [value]="role" severity="secondary" />
                }
              </td>
              <td>
                <p-tag
                  [value]="user.status"
                  [severity]="user.status === 'ACTIVE' ? 'success' : 'warn'"
                />
              </td>
              <td>{{ user.createdAt | date: 'short' }}</td>
              <td class="col-actions">
                @if (isOwner(user)) {
                  <span class="muted">{{ t('detail.ownerLocked') }}</span>
                } @else {
                  <p-button
                    icon="pi pi-ellipsis-v"
                    [rounded]="true"
                    [text]="true"
                    severity="secondary"
                    (onClick)="openActions($event, user, actions, t)"
                    [ariaLabel]="t('detail.actions')"
                  />
                }
              </td>
            </tr>
          </ng-template>
          <ng-template #emptymessage>
            <tr><td colspan="6" class="muted">{{ t('detail.noUsers') }}</td></tr>
          </ng-template>
        </p-table>

        <p-popover #actions appendTo="body" styleClass="row-actions">
          @if (actionUser(); as user) {
            <div class="popover-field">
              <label for="platform-user-roles">{{ t('detail.roles') }}</label>
              <p-multiselect
                inputId="platform-user-roles"
                [options]="roleOptions"
                [(ngModel)]="roleDraft[user.id]"
                [ngModelOptions]="{ standalone: true }"
                optionLabel="label"
                optionValue="value"
                [placeholder]="t('detail.assignRoles')"
                display="chip"
              />
            </div>
            <p-menu [model]="actionItems()" />
          }
        </p-popover>

        <p-dialog
          [(visible)]="createUserOpen"
          [modal]="true"
          [style]="{ width: '30rem' }"
          [header]="t('detail.addUserTitle')"
        >
          <form [formGroup]="userForm" (ngSubmit)="submitUser(t)" class="form">
            <label>
              <span>{{ t('detail.email') }}</span>
              <input pInputText type="email" formControlName="email" autocomplete="off" />
            </label>
            <label>
              <span>{{ t('detail.firstName') }}</span>
              <input pInputText formControlName="firstName" autocomplete="off" />
            </label>
            <label>
              <span>{{ t('detail.password') }}</span>
              <input pInputText type="password" formControlName="password" autocomplete="new-password" />
              <small class="muted">{{ t('detail.passwordHint') }}</small>
            </label>
            <label>
              <span>{{ t('detail.role') }}</span>
              <p-select
                [options]="roleOptions"
                formControlName="roleCode"
                optionLabel="label"
                optionValue="value"
              />
            </label>
            <div class="form-actions">
              <p-button
                type="button"
                severity="secondary"
                [text]="true"
                [label]="t('detail.cancel')"
                (onClick)="createUserOpen.set(false)"
              />
              <p-button
                type="submit"
                [label]="t('detail.create')"
                [disabled]="userForm.invalid || submitting()"
                [loading]="submitting()"
              />
            </div>
          </form>
        </p-dialog>
      } @else if (loading()) {
        <p class="muted">{{ t('detail.loading') }}</p>
      } @else {
        <p class="muted">{{ t('detail.notFound') }}</p>
      }
    </section>
  `,
  styles: `
    .page-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 1rem;
      margin: 1rem 0 1.25rem;
    }
    .page-header h1 { margin: 0 0 0.25rem; font-size: 1.35rem; }
    .page-header p { margin: 0; }
    code { font-size: 0.82rem; color: var(--p-surface-600); }
    .facts {
      display: flex;
      flex-wrap: wrap;
      gap: 2rem;
      margin: 0 0 1.75rem;
      padding: 1rem 1.25rem;
      border: 1px solid var(--p-surface-200);
      border-radius: 10px;
      background: var(--p-surface-0);
    }
    .facts dt {
      color: var(--p-surface-500);
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .facts dd { margin: 0.2rem 0 0; font-weight: 600; }
    .section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin: 0 0 0.75rem;
    }
    h2 { font-size: 1rem; margin: 0; }
    .muted { color: var(--p-surface-500); font-size: 0.85rem; }
    .col-actions {
      width: 4.5rem;
      text-align: end;
    }
    .form { display: flex; flex-direction: column; gap: 0.9rem; }
    .form label { display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.85rem; }
    .form-actions { display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 0.5rem; }
    p-tag { margin-right: 0.25rem; }
  `,
})
export class PlatformCompanyDetailPageComponent implements OnInit {
  // Read from the route rather than a signal input: component input binding
  // is not enabled on this router, and turning it on globally for one page
  // would change how every existing route receives its params.
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(PlatformApiService);
  private readonly transloco = inject(TranslocoService);
  private readonly toast = inject(TvoToastService);
  private readonly confirm = inject(TvoConfirmService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly company = signal<CompanyDetail | null>(null);
  protected readonly users = signal<CompanyUser[]>([]);
  protected readonly loading = signal(true);
  protected readonly submitting = signal(false);
  protected readonly createUserOpen = signal(false);
  protected readonly actionUser = signal<CompanyUser | null>(null);
  protected readonly actionItems = signal<MenuItem[]>([]);
  roleDraft: Record<string, string[]> = {};
  private actionsPanel: Popover | null = null;

  protected readonly roleOptions = ASSIGNABLE_ROLES.map((code) => ({
    label: code,
    value: code,
  }));

  private companyId = '';

  protected readonly userForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    firstName: [''],
    password: ['', [Validators.required, Validators.minLength(10)]],
    roleCode: ['MEMBER', Validators.required],
  });

  ngOnInit(): void {
    loadTranslocoScope(this.transloco, 'platform').subscribe();

    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loading.set(false);
      return;
    }
    this.companyId = id;

    this.api.getCompany(id).subscribe({
      next: (company) => {
        this.company.set(company);
        this.loading.set(false);
        this.loadUsers();
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.toast.error('Failed to load company', err);
      },
    });
  }

  /**
   * Loaded separately from the company: this endpoint carries each user's
   * roles, which the company detail does not, and it is what the row actions
   * refresh against after a change.
   */
  private loadUsers(): void {
    this.api.listCompanyUsers(this.companyId).subscribe({
      next: (users) => {
        this.users.set(users);
        for (const user of users) {
          this.roleDraft[user.id] = this.assignableRolesFrom(user);
        }
      },
      error: (err: unknown) => this.toast.error('Failed to load users', err),
    });
  }

  private assignableRolesFrom(user: CompanyUser): string[] {
    return (user.roles ?? []).filter((r) =>
      (ASSIGNABLE_ROLES as readonly string[]).includes(r),
    );
  }

  /** OWNER is managed by the company itself, so its row offers no actions. */
  protected isOwner(user: CompanyUser): boolean {
    return (user.roles ?? []).includes('OWNER');
  }

  protected openCreateUser(): void {
    this.userForm.reset({
      email: '',
      firstName: '',
      password: '',
      roleCode: 'MEMBER',
    });
    this.createUserOpen.set(true);
  }

  protected submitUser(t: (key: string) => string): void {
    if (this.userForm.invalid || this.submitting()) return;
    this.submitting.set(true);

    const { email, firstName, password, roleCode } = this.userForm.getRawValue();
    this.api
      .createCompanyUser(this.companyId, {
        email,
        password,
        firstName: firstName || undefined,
        roleCodes: [roleCode],
        // Created by an operator in direct contact with the customer, so the
        // email verification round-trip would only get in the way.
        activate: true,
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.createUserOpen.set(false);
          this.toast.success(t('detail.userCreated'));
          this.loadUsers();
        },
        error: (err: unknown) => {
          this.submitting.set(false);
          this.toast.error(t('detail.userCreateFailed'), err);
        },
      });
  }

  protected openActions(
    event: Event,
    user: CompanyUser,
    panel: Popover,
    t: (key: string, params?: Record<string, unknown>) => string,
  ): void {
    this.actionsPanel = panel;
    this.actionUser.set(user);
    if (!this.roleDraft[user.id]) {
      this.roleDraft[user.id] = this.assignableRolesFrom(user);
    }
    this.actionItems.set(this.buildActionItems(user, t, panel));
    panel.toggle(event);
  }

  protected saveRoles(user: CompanyUser, t: (key: string) => string): void {
    const codes = this.roleDraft[user.id] ?? [];
    this.api.setCompanyUserRoles(this.companyId, user.id, codes).subscribe({
      next: (updated) => {
        this.roleDraft[user.id] = this.assignableRolesFrom(updated);
        this.actionsPanel?.hide();
        this.toast.success(t('detail.rolesUpdated'));
        this.loadUsers();
      },
      error: (err: unknown) => this.toast.error(t('detail.rolesFailed'), err),
    });
  }

  private buildActionItems(
    user: CompanyUser,
    t: (key: string, params?: Record<string, unknown>) => string,
    panel: Popover,
  ): MenuItem[] {
    const close = () => panel.hide();
    const items: MenuItem[] = [
      {
        label: t('detail.saveRoles'),
        icon: 'pi pi-save',
        command: () => this.saveRoles(user, t),
      },
      { separator: true },
    ];

    if (user.status === 'DISABLED') {
      items.push({
        label: t('detail.enable'),
        icon: 'pi pi-check',
        command: () => {
          close();
          void this.setStatus(user, 'ACTIVE', t);
        },
      });
    } else {
      items.push({
        label: t('detail.disable'),
        icon: 'pi pi-ban',
        styleClass: 'is-danger',
        command: () => {
          close();
          void this.setStatus(user, 'DISABLED', t);
        },
      });
    }

    return items;
  }

  protected async setStatus(
    user: CompanyUser,
    status: 'ACTIVE' | 'DISABLED',
    t: (key: string, params?: Record<string, unknown>) => string,
  ): Promise<void> {
    if (status === 'DISABLED') {
      // Disabling locks a real person out of their account, so the prompt
      // names them rather than asking a generic "are you sure?".
      const accepted = await this.confirm.ask({
        title: t('detail.disableTitle'),
        message: t('detail.disableMessage', { email: user.email }),
        confirmLabel: t('detail.disable'),
        cancelLabel: t('detail.cancel'),
        tone: 'danger',
      });
      if (!accepted) return;
    }

    this.api.setCompanyUserStatus(this.companyId, user.id, status).subscribe({
      next: () => {
        this.toast.success(t('detail.statusUpdated'));
        this.loadUsers();
      },
      error: (err: unknown) => this.toast.error(t('detail.statusFailed'), err),
    });
  }
}
