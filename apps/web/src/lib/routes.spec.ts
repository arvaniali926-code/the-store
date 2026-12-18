import { describe, expect, it } from 'vitest';
import { queryString } from './routes';

describe('catalog route query construction', () => {
  it('encodes Persian search and keeps only non-empty values', () => {
    expect(queryString({ q: 'کالا', page: 2, empty: '', absent: undefined, missing: null })).toBe('q=%DA%A9%D8%A7%D9%84%D8%A7&page=2');
  });

  it('returns an empty query when there are no active filters', () => {
    expect(queryString({ q: '', page: undefined, category: null })).toBe('');
  });
});
