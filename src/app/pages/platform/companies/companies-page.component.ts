import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule, NonNullableFormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { MenuItem } from 'primeng/api';
import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { Menu } from 'primeng/menu';
import { Popover } from 'primeng/popover';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import {
  CompanyStatus,
  CompanySummary,
  PlatformApiService,
} from '../../../core/platform/platform-api.service';
import { TableState, offsetFromPage } from '../../../core/table';
import { loadTranslocoScope, translateInScope } from '../../../core/i18n/transloco-scope';
import { TvoToastService } from '../../../core/ui/toast.service';
import { TvoConfirmService } from '../../../core/ui/confirm.service';

@Component({
  selector: 'platform-companies-page',
  standalone: true,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
    TranslocoDirective,
    TableModule,
    Tag,
    Button,
    Dialog,
    InputText,
    Select,
    Popover,
    Menu,
  ],
  template: `
    <section class="page" *transloco="let t; scope: 'platform'; prefix: 'platform'">
      <header class="page-header">
        <div>
          <h1>{{ t('companies.title') }}</h1>
          <p>{{ t('companies.description') }}</p>
        </div>
        <p-button
          icon="pi pi-plus"
          [label]="t('companies.create')"
          (onClick)="openCreate()"
        />
      </header>

      <div class="filters">
        <input
          pInputText
          type="search"
          [ngModel]="searchTerm()"
          (ngModelChange)="onSearch($event)"
          [placeholder]="t('companies.searchPlaceholder')"
          [attr.aria-label]="t('companies.searchPlaceholder')"
        />
        <p-select
          [options]="statusOptions(t)"
          [ngModel]="table.query().filters['status'] ?? null"
          (ngModelChange)="table.setFilter('status', $event)"
          [placeholder]="t('companies.anyStatus')"
          [showClear]="true"
          optionLabel="label"
          optionValue="value"
        />
      </div>

      <p-table
        [value]="table.rows()"
        [loading]="table.loading()"
        [lazy]="true"
        [paginator]="true"
        [rows]="table.meta().limit"
        [totalRecords]="table.meta().total"
        [first]="first()"
        (onLazyLoad)="table.onLazyLoad($event)"
        [rowHover]="true"
        dataKey="id"
      >
        <ng-template #header>
          <tr>
            <th pSortableColumn="name">{{ t('companies.name') }}</th>
            <th>{{ t('companies.slug') }}</th>
            <th pSortableColumn="status">{{ t('companies.status') }}</th>
            <th>{{ t('companies.users') }}</th>
            <th pSortableColumn="createdAt">{{ t('companies.createdAt') }}</th>
            <th class="col-actions">{{ t('companies.actions') }}</th>
          </tr>
        </ng-template>
        <ng-template #body let-company>
          <tr>
            <td>
              <a [routerLink]="['/platform/companies', company.id]">{{ company.name }}</a>
            </td>
            <td><code>{{ company.slug }}</code></td>
            <td>
              <p-tag
                [value]="t('status.' + company.status)"
                [severity]="company.status === 'ACTIVE' ? 'success' : 'danger'"
              />
            </td>
            <td>{{ company.userCount }}</td>
            <td>{{ company.createdAt | date: 'short' }}</td>
            <td class="col-actions">
              <p-button
                icon="pi pi-ellipsis-v"
                [rounded]="true"
                [text]="true"
                severity="secondary"
                (onClick)="openActions($event, company, actions, t)"
                [ariaLabel]="t('companies.actions')"
              />
            </td>
          </tr>
        </ng-template>
        <ng-template #emptymessage>
          <tr>
            <td colspan="6" class="muted">{{ t('companies.empty') }}</td>
          </tr>
        </ng-template>
      </p-table>

      <p-popover #actions appendTo="body" styleClass="row-actions">
        @if (actionCompany(); as company) {
          <p-menu [model]="actionItems()" />
        }
      </p-popover>

      <p-dialog
        [(visible)]="createOpen"
        [modal]="true"
        [style]="{ width: '30rem' }"
        [header]="t('companies.createTitle')"
      >
        <form [formGroup]="form" (ngSubmit)="submitCreate(t)" class="form">
          <label>
            <span>{{ t('companies.name') }}</span>
            <input pInputText formControlName="companyName" autocomplete="off" />
          </label>
          <label>
            <span>{{ t('companies.ownerEmail') }}</span>
            <input pInputText type="email" formControlName="ownerEmail" autocomplete="off" />
          </label>
          <label>
            <span>{{ t('companies.ownerPassword') }}</span>
            <input pInputText type="password" formControlName="ownerPassword" autocomplete="new-password" />
            <small class="muted">{{ t('companies.passwordHint') }}</small>
          </label>
          <div class="form-actions">
            <p-button
              type="button"
              severity="secondary"
              [text]="true"
              [label]="t('companies.cancel')"
              (onClick)="createOpen.set(false)"
            />
            <p-button
              type="submit"
              [label]="t('companies.confirmCreate')"
              [disabled]="form.invalid || submitting()"
              [loading]="submitting()"
            />
          </div>
        </form>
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
    .page-header h1 { margin: 0 0 0.25rem; font-size: 1.35rem; }
    .page-header p { margin: 0; color: var(--p-surface-600); font-size: 0.9rem; }
    .filters {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
      margin-bottom: 1rem;
    }
    .filters input[type='search'] { min-width: 16rem; }
    .col-actions {
      width: 4.5rem;
      text-align: end;
    }
    .muted { color: var(--p-surface-500); }
    code { font-size: 0.82rem; color: var(--p-surface-600); }
    .form { display: flex; flex-direction: column; gap: 0.9rem; }
    .form label { display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.85rem; }
    .form-actions { display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 0.5rem; }
  `,
})
export class PlatformCompaniesPageComponent implements OnInit, OnDestroy {
  private readonly api = inject(PlatformApiService);
  private readonly transloco = inject(TranslocoService);
  private readonly toast = inject(TvoToastService);
  private readonly confirm = inject(TvoConfirmService);
  private readonly fb = inject(NonNullableFormBuilder);

  /** Mirrors the input so typing stays responsive while the fetch debounces. */
  protected readonly searchTerm = signal('');
  protected readonly createOpen = signal(false);
  protected readonly submitting = signal(false);
  protected readonly actionCompany = signal<CompanySummary | null>(null);
  protected readonly actionItems = signal<MenuItem[]>([]);
  private actionsPanel: Popover | null = null;

  protected readonly form = this.fb.group({
    companyName: ['', [Validators.required, Validators.minLength(2)]],
    ownerEmail: ['', [Validators.required, Validators.email]],
    ownerPassword: ['', [Validators.required, Validators.minLength(10)]],
  });

  readonly table = new TableState<CompanySummary>({
    fetch: (query) => this.api.listCompanies(query),
    onError: (err: unknown) =>
      this.toast.error(
        translateInScope(this.transloco, 'platform', 'toast.loadFailed'),
        err,
      ),
  });

  ngOnInit(): void {
    loadTranslocoScope(this.transloco, 'platform').subscribe();
  }

  ngOnDestroy(): void {
    this.table.destroy();
  }

  protected onSearch(term: string): void {
    this.searchTerm.set(term);
    this.table.search(term);
  }

  protected first(): number {
    const meta = this.table.meta();
    return offsetFromPage(meta.page, meta.limit);
  }

  protected statusOptions(
    t: (key: string) => string,
  ): Array<{ label: string; value: CompanyStatus }> {
    return [
      { label: t('status.ACTIVE'), value: 'ACTIVE' },
      { label: t('status.SUSPENDED'), value: 'SUSPENDED' },
    ];
  }

  protected openActions(
    event: Event,
    company: CompanySummary,
    panel: Popover,
    t: (key: string, params?: Record<string, unknown>) => string,
  ): void {
    this.actionsPanel = panel;
    this.actionCompany.set(company);
    this.actionItems.set(this.buildActionItems(company, t, panel));
    panel.toggle(event);
  }

  protected openCreate(): void {
    this.form.reset({ companyName: '', ownerEmail: '', ownerPassword: '' });
    this.createOpen.set(true);
  }

  protected submitCreate(t: (key: string) => string): void {
    if (this.form.invalid || this.submitting()) return;
    this.submitting.set(true);

    this.api.createCompany(this.form.getRawValue()).subscribe({
      next: () => {
        this.submitting.set(false);
        this.createOpen.set(false);
        this.toast.success(t('companies.created'));
        this.table.reload();
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        this.toast.error(t('companies.createFailed'), err);
      },
    });
  }

  /**
   * Suspension locks out every user of a customer, so the prompt repeats the
   * company's name rather than asking a generic "are you sure?" — the operator
   * should have to recognise who they are about to cut off.
   */
  protected async suspend(
    company: CompanySummary,
    t: (key: string, params?: Record<string, unknown>) => string,
  ): Promise<void> {
    const accepted = await this.confirm.ask({
      title: t('companies.suspendTitle'),
      message: t('companies.suspendMessage', { name: company.name }),
      confirmLabel: t('companies.suspend'),
      cancelLabel: t('companies.cancel'),
      tone: 'danger',
    });
    if (!accepted) return;
    this.setStatus(company, 'SUSPENDED', t);
  }

  protected async reinstate(
    company: CompanySummary,
    t: (key: string, params?: Record<string, unknown>) => string,
  ): Promise<void> {
    const accepted = await this.confirm.ask({
      title: t('companies.reinstateTitle'),
      message: t('companies.reinstateMessage', { name: company.name }),
      confirmLabel: t('companies.reinstate'),
      cancelLabel: t('companies.cancel'),
    });
    if (!accepted) return;
    this.setStatus(company, 'ACTIVE', t);
  }

  private setStatus(
    company: CompanySummary,
    status: 'ACTIVE' | 'SUSPENDED',
    t: (key: string) => string,
  ): void {
    this.api.setCompanyStatus(company.id, status).subscribe({
      next: () => {
        this.toast.success(
          status === 'SUSPENDED'
            ? t('companies.suspended')
            : t('companies.reinstated'),
        );
        this.table.reload();
      },
      error: (err: unknown) => this.toast.error(t('companies.statusFailed'), err),
    });
  }

  private buildActionItems(
    company: CompanySummary,
    t: (key: string, params?: Record<string, unknown>) => string,
    panel: Popover,
  ): MenuItem[] {
    const close = () => panel.hide();

    if (company.status === 'ACTIVE') {
      return [
        {
          label: t('companies.suspend'),
          icon: 'pi pi-ban',
          styleClass: 'is-danger',
          command: () => {
            close();
            void this.suspend(company, t);
          },
        },
      ];
    }

    return [
      {
        label: t('companies.reinstate'),
        icon: 'pi pi-check-circle',
        command: () => {
          close();
          void this.reinstate(company, t);
        },
      },
    ];
  }
}
