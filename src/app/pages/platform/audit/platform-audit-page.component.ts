import { DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { InputText } from 'primeng/inputtext';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import {
  CompanySummary,
  PlatformApiService,
  PlatformAuditEntry,
} from '../../../core/platform/platform-api.service';
import { TableState, createTableQuery, offsetFromPage } from '../../../core/table';
import { loadTranslocoScope, translateInScope } from '../../../core/i18n/transloco-scope';
import { TvoToastService } from '../../../core/ui/toast.service';

/**
 * The audit log across every tenant.
 *
 * Distinct from the tenant-scoped `/app/audit`: this one answers "what
 * happened on the platform", including the actions of platform operators
 * themselves, which are recorded with no company at all.
 */
@Component({
  selector: 'platform-audit-page',
  standalone: true,
  imports: [DatePipe, FormsModule, TranslocoDirective, TableModule, InputText, Select],
  template: `
    <section class="page" *transloco="let t; scope: 'platform'; prefix: 'platform'">
      <header class="page-header">
        <h1>{{ t('audit.title') }}</h1>
        <p>{{ t('audit.description') }}</p>
      </header>

      <div class="filters">
        <input
          pInputText
          type="search"
          [ngModel]="searchTerm()"
          (ngModelChange)="onSearch($event)"
          [placeholder]="t('audit.searchPlaceholder')"
          [attr.aria-label]="t('audit.searchPlaceholder')"
        />
        <p-select
          [options]="companyOptions()"
          [ngModel]="table.query().filters['companyId'] ?? null"
          (ngModelChange)="table.setFilter('companyId', $event)"
          [placeholder]="t('audit.anyCompany')"
          [showClear]="true"
          [filter]="true"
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
            <th pSortableColumn="createdAt">{{ t('audit.when') }}</th>
            <th>{{ t('audit.company') }}</th>
            <th pSortableColumn="action">{{ t('audit.action') }}</th>
            <th>{{ t('audit.resource') }}</th>
          </tr>
        </ng-template>
        <ng-template #body let-entry>
          <tr>
            <td>{{ entry.createdAt | date: 'short' }}</td>
            <td>
              @if (entry.companyId) {
                {{ companyName(entry.companyId) }}
              } @else {
                <span class="platform-tag">{{ t('audit.platformLevel') }}</span>
              }
            </td>
            <td><code>{{ entry.action }}</code></td>
            <td class="muted">{{ entry.resourceType }} {{ entry.resourceId }}</td>
          </tr>
        </ng-template>
        <ng-template #emptymessage>
          <tr><td colspan="4" class="muted">{{ t('audit.empty') }}</td></tr>
        </ng-template>
      </p-table>
    </section>
  `,
  styles: `
    .page-header { margin-bottom: 1.25rem; }
    .page-header h1 { margin: 0 0 0.25rem; font-size: 1.35rem; }
    .page-header p { margin: 0; color: var(--p-surface-600); font-size: 0.9rem; }
    .filters { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1rem; }
    .filters input[type='search'] { min-width: 16rem; }
    code { font-size: 0.82rem; }
    .muted { color: var(--p-surface-500); }
    .platform-tag {
      padding: 0.1rem 0.45rem;
      border-radius: 999px;
      background: var(--p-surface-900);
      color: #fff;
      font-size: 0.7rem;
      font-weight: 600;
    }
  `,
})
export class PlatformAuditPageComponent implements OnInit, OnDestroy {
  private readonly api = inject(PlatformApiService);
  private readonly transloco = inject(TranslocoService);
  private readonly toast = inject(TvoToastService);

  protected readonly searchTerm = signal('');
  protected readonly companyOptions = signal<
    Array<{ label: string; value: string }>
  >([]);
  private readonly companyNames = signal<Map<string, string>>(new Map());

  readonly table = new TableState<PlatformAuditEntry>({
    fetch: (query) => this.api.listAudit(query),
    onError: (err: unknown) =>
      this.toast.error(
        translateInScope(this.transloco, 'platform', 'toast.loadFailed'),
        err,
      ),
  });

  ngOnInit(): void {
    loadTranslocoScope(this.transloco, 'platform').subscribe();
    this.loadCompanies();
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

  protected companyName(id: string): string {
    return this.companyNames().get(id) ?? id;
  }

  /**
   * Loads the tenant list once to label rows and fill the filter. Audit rows
   * carry only a company id, and an id tells an operator nothing.
   */
  private loadCompanies(): void {
    this.api
      .listCompanies({ ...createTableQuery(), limit: 100 })
      .subscribe({
        next: (page) => {
          this.companyOptions.set(
            page.data.map((c: CompanySummary) => ({
              label: c.name,
              value: c.id,
            })),
          );
          this.companyNames.set(
            new Map(page.data.map((c: CompanySummary) => [c.id, c.name])),
          );
        },
        error: () => {
          // Non-fatal: the log still renders with raw ids.
        },
      });
  }
}
