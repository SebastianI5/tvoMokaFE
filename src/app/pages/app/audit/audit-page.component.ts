import { DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Button } from 'primeng/button';
import { DatePicker } from 'primeng/datepicker';
import { IconField } from 'primeng/iconfield';
import { InputIcon } from 'primeng/inputicon';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { SortIcon, TableModule } from 'primeng/table';
import { AdminApiService, AuditEntry } from '../../../core/admin/admin-api.service';
import { AuditActionOption } from '../../../core/audit/audit-actions.catalog';
import { loadTranslocoScope, translateInScope } from '../../../core/i18n/transloco-scope';
import {
  TableState,
  fromUrlParams,
  offsetFromPage,
  toUrlParams,
} from '../../../core/table';
import { TvoToastService } from '../../../core/ui/toast.service';

const FILTER_KEYS = ['action', 'from', 'to'] as const;

@Component({
  selector: 'app-audit-page',
  standalone: true,
  imports: [
    TranslocoDirective,
    TableModule,
    DatePipe,
    FormsModule,
    InputText,
    IconField,
    InputIcon,
    Select,
    DatePicker,
    Button,
    SortIcon,
  ],
  template: `
    <section class="page" *transloco="let t; scope: 'admin'; prefix: 'admin'">
      <header class="page-header">
        <h1>{{ t('audit.title') }}</h1>
        <p>{{ t('audit.description') }}</p>
      </header>

      <div class="filters">
        <p-iconfield class="filter-search">
          <p-inputicon class="pi pi-search" />
          <input
            pInputText
            type="search"
            [ngModel]="searchTerm()"
            (ngModelChange)="onSearch($event)"
            [placeholder]="t('audit.searchPlaceholder')"
            [attr.aria-label]="t('audit.searchPlaceholder')"
          />
        </p-iconfield>

        <p-select
          [options]="actionOptions()"
          [ngModel]="actionFilter()"
          (ngModelChange)="onAction($event)"
          optionLabel="label"
          optionValue="value"
          [showClear]="true"
          [filter]="true"
          [placeholder]="t('audit.action')"
          [attr.aria-label]="t('audit.action')"
          styleClass="filter-select"
        />

        <p-datepicker
          [ngModel]="fromFilter()"
          (ngModelChange)="onFrom($event)"
          [showIcon]="true"
          [showClear]="true"
          dateFormat="yy-mm-dd"
          [placeholder]="t('audit.from')"
          [attr.aria-label]="t('audit.from')"
          styleClass="filter-date"
        />

        <p-datepicker
          [ngModel]="toFilter()"
          (ngModelChange)="onTo($event)"
          [showIcon]="true"
          [showClear]="true"
          dateFormat="yy-mm-dd"
          [placeholder]="t('audit.to')"
          [attr.aria-label]="t('audit.to')"
          styleClass="filter-date"
        />

        @if (hasActiveFilters()) {
          <p-button
            [label]="t('audit.clearFilters')"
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
            <th pSortableColumn="createdAt" style="width: 14rem">
              {{ t('audit.when') }}
              <p-sort-icon field="createdAt" />
            </th>
            <th pSortableColumn="action">
              {{ t('audit.action') }}
              <p-sort-icon field="action" />
            </th>
            <th>{{ t('audit.actor') }}</th>
            <th>{{ t('audit.resource') }}</th>
          </tr>
        </ng-template>
        <ng-template #body let-entry>
          <tr>
            <td>{{ entry.createdAt | date: 'medium' }}</td>
            <td>
              <span class="action-key">{{ entry.action }}</span>
              @if (actionDescription(entry.action); as description) {
                <span class="action-desc">{{ description }}</span>
              }
            </td>
            <td>{{ entry.actorUserId || '—' }}</td>
            <td>
              @if (entry.resourceType) {
                {{ entry.resourceType }}
                @if (entry.resourceId) {
                  / {{ entry.resourceId }}
                }
              } @else {
                —
              }
            </td>
          </tr>
        </ng-template>
        <ng-template #emptymessage>
          <tr>
            <td colspan="4" class="empty-cell">
              {{ hasActiveFilters() ? t('table.noResults') : t('audit.empty') }}
            </td>
          </tr>
        </ng-template>
      </p-table>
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
    .filters {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
      margin-bottom: 1rem;
      align-items: center;
    }
    .filter-search {
      flex: 1 1 20rem;
      max-width: 28rem;
    }
    .filter-search input {
      width: 100%;
    }
    :host ::ng-deep .filter-select {
      min-width: 14rem;
    }
    :host ::ng-deep .filter-date input {
      width: 10rem;
    }
    .action-key {
      display: block;
      font-family: var(--font-mono, ui-monospace, monospace);
      font-size: 0.85rem;
    }
    .action-desc {
      display: block;
      color: var(--p-text-muted-color);
      font-size: 0.8rem;
    }
    .empty-cell {
      text-align: center;
      padding: 2rem 1rem;
      color: var(--p-text-muted-color);
    }
  `,
})
export class AuditPageComponent implements OnInit, OnDestroy {
  private readonly api = inject(AdminApiService);
  private readonly transloco = inject(TranslocoService);
  private readonly toast = inject(TvoToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly actionOptions = signal<Array<{ label: string; value: string }>>([]);
  private readonly actionMeta = signal<Map<string, string>>(new Map());

  readonly table = new TableState<AuditEntry>({
    fetch: (query) => this.api.listAudit(query),
    initial: fromUrlParams((key) => this.route.snapshot.queryParamMap.get(key), FILTER_KEYS),
    onError: (err: unknown) =>
      this.toast.error(
        translateInScope(this.transloco, 'admin', 'toast.loadFailed'),
        err,
        translateInScope(this.transloco, 'admin', 'audit.loadError'),
      ),
    onQueryChange: (query) => {
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: toUrlParams(query),
        replaceUrl: true,
      });
    },
  });

  ngOnInit(): void {
    loadTranslocoScope(this.transloco, 'admin').subscribe(() => {
      this.loadActions();
      // p-table in lazy mode fires onLazyLoad on init, which runs the fetch.
    });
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

  actionFilter(): string | null {
    return (this.table.query().filters['action'] as string) ?? null;
  }

  fromFilter(): Date | null {
    return this.toDate(this.table.query().filters['from']);
  }

  toFilter(): Date | null {
    return this.toDate(this.table.query().filters['to']);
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

  onAction(action: string | null): void {
    this.table.setFilter('action', action);
  }

  onFrom(date: Date | null): void {
    this.table.setFilter('from', date ? this.startOfDay(date) : null);
  }

  onTo(date: Date | null): void {
    // Inclusive upper bound: the API compares against created_at directly, so
    // a bare date would exclude everything logged later that same day.
    this.table.setFilter('to', date ? this.endOfDay(date) : null);
  }

  clearFilters(): void {
    this.table.clearFilters();
  }

  actionDescription(action: string): string | undefined {
    return this.actionMeta().get(action);
  }

  private loadActions(): void {
    this.api.listAuditActions().subscribe({
      next: (options: AuditActionOption[]) => {
        const labelled = options.map((option) => ({
          label: this.actionLabel(option),
          value: option.action,
        }));
        this.actionOptions.set([...labelled].sort((a, b) => a.label.localeCompare(b.label)));
        this.actionMeta.set(new Map(labelled.map((option) => [option.value, option.label])));
      },
      error: () => {
        // A missing catalog only costs the dropdown labels; the log still loads.
        this.actionOptions.set([]);
      },
    });
  }

  /**
   * Prefers the translated label over the API's description: the catalog
   * endpoint has no notion of the viewer's locale, so its English text is only
   * a fallback for an action this build does not know yet.
   */
  private actionLabel(option: AuditActionOption): string {
    const key = `audit.actions.${option.action}`;
    const translated = translateInScope(this.transloco, 'admin', key);
    return !translated || translated.endsWith(key) ? option.description : translated;
  }

  private toDate(value: unknown): Date | null {
    if (value instanceof Date) return value;
    if (typeof value === 'string' && value) {
      const parsed = new Date(value);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    return null;
  }

  private startOfDay(date: Date): Date {
    const copy = new Date(date);
    copy.setHours(0, 0, 0, 0);
    return copy;
  }

  private endOfDay(date: Date): Date {
    const copy = new Date(date);
    copy.setHours(23, 59, 59, 999);
    return copy;
  }
}
