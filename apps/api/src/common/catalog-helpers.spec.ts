import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { parseCatalogQuery, uniqueSlug } from './catalog-helpers';

describe('catalog query parsing and slug allocation', () => {
  it('parses Persian pagination and exact Toman filters into Rial', () => {
    expect(parseCatalogQuery({
      q: ' لپ‌تاپ ۱۴ ',
      page: '۳',
      pageSize: '۲۴',
      minPriceToman: '۲۰۰',
      maxPriceToman: '۵۰۰',
      sort: 'price-desc',
      spec_ramGb: '16',
    }, new Set(['ramGb']))).toEqual({
      q: 'لپ تاپ 14',
      brand: undefined,
      category: undefined,
      minPriceRial: 2_000n,
      maxPriceRial: 5_000n,
      sort: 'price-desc',
      page: 3,
      pageSize: 24,
      specifications: { ramGb: '16' },
    });
  });

  it('rejects unsupported, repeated, or non-filterable query parameters', () => {
    expect(() => parseCatalogQuery({ debug: '1' }, new Set())).toThrow(BadRequestException);
    expect(() => parseCatalogQuery({ q: ['one', 'two'] }, new Set())).toThrow(BadRequestException);
    expect(() => parseCatalogQuery({ spec_private: 'x' }, new Set())).toThrow(BadRequestException);
  });

  it('rejects reversed price ranges and invalid page sizes', () => {
    expect(() => parseCatalogQuery({ minPriceToman: '501', maxPriceToman: '500' }, new Set())).toThrow(BadRequestException);
    expect(() => parseCatalogQuery({ pageSize: '61' }, new Set())).toThrow(BadRequestException);
  });

  it('allocates a deterministic suffix when a slug already exists', async () => {
    const occupied = new Set(['laptop-a14', 'laptop-a14-2']);
    const delegate = {
      findUnique: async ({ where }: { where: { slug: string } }) => occupied.has(where.slug) ? { slug: where.slug } : null,
    };
    await expect(uniqueSlug(delegate, 'Laptop A14', 'ignored')).resolves.toBe('laptop-a14-3');
  });

  it('preserves an existing slug when it belongs to the record being updated', async () => {
    const delegate = { findUnique: async ({ where }: { where: { slug: string } }) => ({ slug: where.slug }) };
    await expect(uniqueSlug(delegate, 'Existing Slug', 'ignored', 'existing-slug')).resolves.toBe('existing-slug');
  });
});
