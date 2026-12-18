import { describe, expect, it } from 'vitest';
import { hasCatalogDataError } from './catalog-status';
import type { ProductListResponse } from './types';

const emptyCatalog: ProductListResponse = {
  items: [],
  pagination: { page: 1, pageSize: 12, total: 0, totalPages: 0 },
};

describe('catalog listing availability', () => {
  it('distinguishes a healthy empty catalog from an unavailable API', () => {
    expect(hasCatalogDataError(emptyCatalog)).toBe(false);
    expect(hasCatalogDataError({ ...emptyCatalog, serviceUnavailable: true })).toBe(true);
    expect(hasCatalogDataError(null)).toBe(true);
  });
});
