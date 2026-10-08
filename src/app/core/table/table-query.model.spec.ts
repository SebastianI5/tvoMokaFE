import {
  createTableQuery,
  fromUrlParams,
  offsetFromPage,
  orderFromSortOrder,
  pageFromOffset,
  toHttpParams,
  toUrlParams,
} from './table-query.model';

describe('toHttpParams', () => {
  it('always sends the paging triplet', () => {
    const params = toHttpParams(createTableQuery());
    expect(params.get('page')).toBe('1');
    expect(params.get('limit')).toBe('25');
    expect(params.get('order')).toBe('desc');
  });

  it('omits empty filters instead of sending blanks', () => {
    // The API runs forbidNonWhitelisted + typed enums: `status=` would 400.
    const params = toHttpParams(
      createTableQuery({
        search: '   ',
        filters: { status: '', role: null, emailVerified: undefined },
      }),
    );
    expect(params.has('search')).toBe(false);
    expect(params.has('status')).toBe(false);
    expect(params.has('role')).toBe(false);
    expect(params.has('emailVerified')).toBe(false);
  });

  it('trims the search term', () => {
    const params = toHttpParams(createTableQuery({ search: '  mario  ' }));
    expect(params.get('search')).toBe('mario');
  });

  it('serialises dates as ISO strings and keeps false filters', () => {
    const from = new Date('2026-01-01T00:00:00.000Z');
    const params = toHttpParams(createTableQuery({ filters: { from, emailVerified: false } }));
    expect(params.get('from')).toBe('2026-01-01T00:00:00.000Z');
    expect(params.get('emailVerified')).toBe('false');
  });
});

describe('paging maths', () => {
  it('maps a PrimeNG row offset to a 1-based page', () => {
    expect(pageFromOffset(0, 25)).toBe(1);
    expect(pageFromOffset(25, 25)).toBe(2);
    expect(pageFromOffset(50, 25)).toBe(3);
  });

  it('survives a zero page size', () => {
    expect(pageFromOffset(0, 0)).toBe(1);
  });

  it('round-trips page and offset', () => {
    expect(pageFromOffset(offsetFromPage(4, 10), 10)).toBe(4);
  });

  it('reads PrimeNG sort direction', () => {
    expect(orderFromSortOrder(1)).toBe('asc');
    expect(orderFromSortOrder(-1)).toBe('desc');
    expect(orderFromSortOrder(undefined)).toBe('desc');
  });
});

describe('URL round-trip', () => {
  it('keeps default values out of the URL', () => {
    expect(toUrlParams(createTableQuery())).toEqual({});
  });

  it('writes only what differs from the defaults', () => {
    const params = toUrlParams(
      createTableQuery({
        page: 3,
        sort: 'email',
        order: 'asc',
        search: 'mario',
        filters: { status: 'ACTIVE' },
      }),
    );
    expect(params).toEqual({
      page: '3',
      sort: 'email',
      order: 'asc',
      search: 'mario',
      status: 'ACTIVE',
    });
  });

  it('restores a query from URL params', () => {
    const source = {
      page: '2',
      sort: 'email',
      order: 'asc',
      search: 'rossi',
      status: 'ACTIVE',
    } as Record<string, string>;

    const query = fromUrlParams((key) => source[key] ?? null, ['status']);

    expect(query.page).toBe(2);
    expect(query.sort).toBe('email');
    expect(query.order).toBe('asc');
    expect(query.search).toBe('rossi');
    expect(query.filters['status']).toBe('ACTIVE');
  });

  it('ignores junk in the URL rather than forwarding it', () => {
    const source = { page: 'abc', order: 'sideways' } as Record<string, string>;
    const query = fromUrlParams((key) => source[key] ?? null, []);
    expect(query.page).toBe(1);
    expect(query.order).toBe('desc');
  });
});
