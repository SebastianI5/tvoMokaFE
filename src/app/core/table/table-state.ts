import { Signal, signal } from '@angular/core';
import { Observable, Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { EMPTY_META, PaginatedResult, PaginationMeta } from './paginated-result.model';
import {
  SortOrder,
  TableFilters,
  TableQuery,
  createTableQuery,
  orderFromSortOrder,
  pageFromOffset,
} from './table-query.model';

/**
 * Subset of PrimeNG's `TableLazyLoadEvent` this state consumes. PrimeNG types
 * these as nullable, so the nulls are accepted here rather than cast away at
 * every call site.
 */
export interface LazyLoadEvent {
  first?: number | null;
  rows?: number | null;
  sortField?: string | string[] | null;
  sortOrder?: number | null;
}

export interface TableStateOptions<T> {
  fetch: (query: TableQuery) => Observable<PaginatedResult<T>>;
  initial?: Partial<TableQuery>;
  /** Delay before a typed search triggers a request. */
  searchDebounceMs?: number;
  onError?: (error: unknown) => void;
  /** Called after every successful fetch, e.g. to sync the URL. */
  onQueryChange?: (query: TableQuery) => void;
}

/**
 * Shared state for a server-paginated list: holds the query, runs the fetch,
 * and exposes rows/meta/loading as signals.
 *
 * Deliberately not a component wrapper around `p-table` — list pages differ too
 * much in columns and row actions for that to pay off, while the logic worth
 * sharing (debounce, request ordering, paging maths) lives here.
 */
export class TableState<T> {
  private readonly _rows = signal<T[]>([]);
  private readonly _meta = signal<PaginationMeta>(EMPTY_META);
  private readonly _loading = signal(false);
  private readonly _query = signal<TableQuery>(createTableQuery());

  readonly rows: Signal<T[]> = this._rows.asReadonly();
  readonly meta: Signal<PaginationMeta> = this._meta.asReadonly();
  readonly loading: Signal<boolean> = this._loading.asReadonly();
  readonly query: Signal<TableQuery> = this._query.asReadonly();

  private readonly searchInput = new Subject<string>();
  private searchSub: Subscription;
  private inFlight: Subscription | null = null;
  /** Guards against an earlier slow response overwriting a newer one. */
  private requestId = 0;

  constructor(private readonly options: TableStateOptions<T>) {
    this._query.set(createTableQuery(options.initial));

    this.searchSub = this.searchInput
      .pipe(debounceTime(options.searchDebounceMs ?? 300), distinctUntilChanged())
      .subscribe((term) => {
        this.patch({ search: term || undefined, page: 1 });
      });
  }

  /** Call from the component's `ngOnDestroy`. */
  destroy(): void {
    this.searchSub.unsubscribe();
    this.inFlight?.unsubscribe();
  }

  /** Feeds the debounced search; safe to call on every keystroke. */
  search(term: string): void {
    this.searchInput.next(term);
  }

  setFilter(key: string, value: TableFilters[string]): void {
    this.patch({
      filters: { ...this._query().filters, [key]: value },
      page: 1,
    });
  }

  clearFilters(): void {
    this.patch({ filters: {}, search: undefined, page: 1 });
  }

  setPage(page: number): void {
    this.patch({ page });
  }

  setSort(sort: string, order: SortOrder): void {
    this.patch({ sort, order, page: 1 });
  }

  /** Bind to `(onLazyLoad)` on a `p-table` in lazy mode. */
  onLazyLoad(event: LazyLoadEvent): void {
    const current = this._query();
    const limit = event.rows ?? current.limit;
    const page = pageFromOffset(event.first ?? 0, limit);

    const sortField = Array.isArray(event.sortField) ? event.sortField[0] : event.sortField;

    const next: Partial<TableQuery> = { page, limit };
    if (sortField) {
      next.sort = sortField;
      next.order = orderFromSortOrder(event.sortOrder ?? undefined);
    }

    // PrimeNG fires onLazyLoad on init and on every sort/page change; skipping
    // no-op events avoids a duplicate request for the same query.
    if (
      current.page === next.page &&
      current.limit === next.limit &&
      current.sort === next.sort &&
      (next.sort === undefined || current.order === next.order) &&
      this._meta() !== EMPTY_META
    ) {
      return;
    }

    this.patch(next);
  }

  /** Re-runs the current query, e.g. after a row mutation. */
  reload(): void {
    this.fetch();
  }

  private patch(partial: Partial<TableQuery>): void {
    this._query.set({ ...this._query(), ...partial });
    this.fetch();
  }

  private fetch(): void {
    const query = this._query();
    const id = ++this.requestId;

    this._loading.set(true);
    this.inFlight?.unsubscribe();

    this.inFlight = this.options.fetch(query).subscribe({
      next: (result) => {
        if (id !== this.requestId) return;
        this._rows.set(result.data);
        this._meta.set(result.meta);
        this._loading.set(false);
        this.options.onQueryChange?.(query);
      },
      error: (error: unknown) => {
        if (id !== this.requestId) return;
        this._loading.set(false);
        this.options.onError?.(error);
      },
    });
  }
}
