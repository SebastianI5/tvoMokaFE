import { HttpParams } from '@angular/common/http';

export type SortOrder = 'asc' | 'desc';

/** Filter values a list page adds on top of the shared pagination params. */
export type TableFilters = Record<string, string | number | boolean | Date | null | undefined>;

export interface TableQuery {
  page: number;
  limit: number;
  sort?: string;
  order: SortOrder;
  search?: string;
  filters: TableFilters;
}

export const DEFAULT_LIMIT = 25;

export function createTableQuery(overrides: Partial<TableQuery> = {}): TableQuery {
  return {
    page: 1,
    limit: DEFAULT_LIMIT,
    order: 'desc',
    filters: {},
    ...overrides,
  };
}

/**
 * Serialises a query for the API. Empty values are omitted rather than sent
 * blank: the backend runs `forbidNonWhitelisted`, and an empty string would
 * fail validation on typed filters such as enums.
 */
export function toHttpParams(query: TableQuery): HttpParams {
  let params = new HttpParams()
    .set('page', String(query.page))
    .set('limit', String(query.limit))
    .set('order', query.order);

  if (query.sort) {
    params = params.set('sort', query.sort);
  }

  const search = query.search?.trim();
  if (search) {
    params = params.set('search', search);
  }

  for (const [key, value] of Object.entries(query.filters)) {
    if (value === null || value === undefined || value === '') continue;
    params = params.set(key, value instanceof Date ? value.toISOString() : String(value));
  }

  return params;
}

/**
 * PrimeNG reports paging as a row offset (`first`) and page size (`rows`);
 * the API speaks 1-based pages.
 */
export function pageFromOffset(first: number, rows: number): number {
  if (!rows) return 1;
  return Math.floor(first / rows) + 1;
}

export function offsetFromPage(page: number, limit: number): number {
  return (page - 1) * limit;
}

/** PrimeNG sort direction is 1 (asc) / -1 (desc). */
export function orderFromSortOrder(sortOrder: number | null | undefined): SortOrder {
  return sortOrder === 1 ? 'asc' : 'desc';
}

/** Strips query params that only carry default values, keeping URLs short. */
export function toUrlParams(query: TableQuery): Record<string, string> {
  const params: Record<string, string> = {};
  if (query.page !== 1) params['page'] = String(query.page);
  if (query.limit !== DEFAULT_LIMIT) params['limit'] = String(query.limit);
  if (query.sort) params['sort'] = query.sort;
  if (query.order !== 'desc') params['order'] = query.order;
  const search = query.search?.trim();
  if (search) params['search'] = search;

  for (const [key, value] of Object.entries(query.filters)) {
    if (value === null || value === undefined || value === '') continue;
    params[key] = value instanceof Date ? value.toISOString() : String(value);
  }
  return params;
}

/** Rebuilds a query from URL params so a filtered list survives a reload. */
export function fromUrlParams(
  read: (key: string) => string | null,
  filterKeys: readonly string[],
): TableQuery {
  const query = createTableQuery();

  const page = Number(read('page'));
  if (Number.isFinite(page) && page >= 1) query.page = page;

  const limit = Number(read('limit'));
  if (Number.isFinite(limit) && limit >= 1) query.limit = limit;

  const sort = read('sort');
  if (sort) query.sort = sort;

  const order = read('order');
  if (order === 'asc' || order === 'desc') query.order = order;

  const search = read('search');
  if (search) query.search = search;

  for (const key of filterKeys) {
    const value = read(key);
    if (value !== null && value !== '') query.filters[key] = value;
  }

  return query;
}
