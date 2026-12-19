import { BadRequestException } from '@nestjs/common';
import { Prisma, SpecificationValueType } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service';
import { CatalogService } from './catalog.service';

const sentinel = 'PRIVATE_CATALOG_FIELD_MUST_NOT_ESCAPE';

function publicRecord() {
  const media = {
    id: '10000000-0000-4000-8000-000000000001',
    altText: 'تصویرسازی ساختگی؛ تصویر محصول واقعی نیست',
    mimeType: 'image/svg+xml',
    width: 900,
    height: 620,
    isPrimary: true,
    sortOrder: 0,
    localAssetPath: `${sentinel}/media.svg`,
  };
  return {
    id: '20000000-0000-4000-8000-000000000001',
    slug: 'demo-laptop-a14',
    title: 'لپ‌تاپ نمونه A14',
    modelName: 'مدل آزمایشی A14',
    shortDescription: 'رکورد ساختگی برای آزمون.',
    description: 'این محصول کاملاً ساختگی است.',
    seoTitle: 'مدل ساختگی',
    seoDescription: 'توضیح نمونه',
    normalizedSearch: sentinel,
    supplierId: sentinel,
    unitCostRial: 123n,
    publishedAt: new Date('2026-12-18T12:00:00.000Z'),
    brand: { name: 'برند آزمایشی', slug: 'demo-brand' },
    category: { name: 'دستهٔ نمونه', slug: 'demo-category' },
    variants: [{
      id: '30000000-0000-4000-8000-000000000001',
      productId: '20000000-0000-4000-8000-000000000001',
      sku: sentinel,
      partNumber: 'SAMPLE-A14',
      label: '۱۶ گیگابایت',
      isActive: true,
      isDefault: true,
      priceRial: 689_000_000n,
      priceCurrencyCode: 'IRR',
      priceValidUntil: null,
      costRial: 5n,
      supplierName: sentinel,
      priceHistory: [{ reason: sentinel, source: sentinel }],
      specifications: [{
        id: '40000000-0000-4000-8000-000000000001',
        variantId: '30000000-0000-4000-8000-000000000001',
        definitionId: '50000000-0000-4000-8000-000000000001',
        valueText: null,
        valueInteger: 16n,
        valueDecimal: null,
        valueBoolean: null,
        unitCode: 'GB',
        source: sentinel,
        verificationStatus: 'UNVERIFIED',
        definition: { id: '50000000-0000-4000-8000-000000000001', key: 'ramGb', label: 'حافظهٔ رم', groupKey: 'memory', isActive: true },
      }],
      media: [media],
    }],
    media: [media],
  };
}

function adminPriceRecord(amountRial: bigint, history: Array<Record<string, unknown>>) {
  const now = new Date('2026-12-18T12:00:00.000Z');
  return {
    id: '20000000-0000-4000-8000-000000000002',
    brandId: '60000000-0000-4000-8000-000000000002',
    categoryId: '70000000-0000-4000-8000-000000000002',
    title: 'محصول آزمایشی',
    slug: 'sample-price-history',
    modelName: 'مدل ساختگی',
    shortDescription: 'توضیح ساختگی برای تست قیمت.',
    description: 'این رکورد فقط برای آزمون قیمت ساختگی است.',
    seoTitle: null,
    seoDescription: null,
    normalizedSearch: 'محصول آزمایشی',
    lowestPriceRial: amountRial,
    publicationStatus: 'DRAFT',
    publishedAt: null,
    createdById: null,
    publishedById: null,
    createdAt: now,
    updatedAt: now,
    brand: { id: '60000000-0000-4000-8000-000000000002', name: 'برند آزمایشی', slug: 'sample-brand', isActive: true },
    category: { id: '70000000-0000-4000-8000-000000000002', name: 'دستهٔ نمونه', slug: 'sample-category', isActive: true },
    variants: [{
      id: '30000000-0000-4000-8000-000000000002',
      productId: '20000000-0000-4000-8000-000000000002',
      sku: 'SAMPLE-PRICE-001',
      partNumber: null,
      label: 'پیکربندی آزمایشی',
      isActive: true,
      isDefault: true,
      priceRial: amountRial,
      priceCurrencyCode: 'IRR',
      priceValidUntil: null,
      priceUpdatedAt: now,
      normalizedSearch: 'sample price',
      createdAt: now,
      updatedAt: now,
      specifications: [],
      media: [],
      priceHistory: history,
    }],
    media: [],
  };
}

describe('public catalog response projection', () => {
  it('builds filter choices from published product values, not configured but unused enum options', async () => {
    const prisma = {
      category: { findUnique: vi.fn().mockResolvedValue(null) },
      specificationDefinition: { findMany: vi.fn().mockResolvedValue([{ id: 'cpu-definition', key: 'cpuFamily', label: 'پردازنده', groupKey: 'performance', valueType: SpecificationValueType.TEXT, unitCode: null }]) },
      productSpecification: { findMany: vi.fn().mockResolvedValue([{ valueText: 'پردازندهٔ نمونه A', valueInteger: null, valueDecimal: null, valueBoolean: null }, { valueText: 'پردازندهٔ نمونه B', valueInteger: null, valueDecimal: null, valueBoolean: null }, { valueText: 'پردازندهٔ نمونه A', valueInteger: null, valueDecimal: null, valueBoolean: null }]) },
    } as unknown as PrismaService;
    const response = await new CatalogService(prisma).listPublicFilters();
    expect(response.items).toEqual([{ key: 'cpuFamily', label: 'پردازنده', groupKey: 'performance', valueType: 'TEXT', unitCode: null, options: ['پردازندهٔ نمونه A', 'پردازندهٔ نمونه B'] }]);
    expect(prisma.productSpecification.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ definitionId: 'cpu-definition' }) }));
  });
  it('projects only approved public fields from records containing private values', async () => {
    const record = publicRecord();
    const prisma = { product: { findFirst: vi.fn().mockResolvedValue(record) } } as unknown as PrismaService;
    const service = new CatalogService(prisma);
    const response = await service.getPublicProduct('demo-laptop-a14');
    const serialized = JSON.stringify(response);

    expect(response.priceRange?.min.amount).toBe('689000000');
    expect(response.availability).toBe('UNKNOWN');
    expect(response.variants[0].availability).toBe('UNKNOWN');
    expect(response.priceRange?.min.display).toEqual({ amount: '68900000', unit: 'TOMAN', exact: true, factor: { numerator: 1, denominator: 10 } });
    expect(response.variants[0]).not.toHaveProperty('sku');
    expect(response.variants[0]).not.toHaveProperty('priceHistory');
    expect(response.variants[0].specifications[0]).not.toHaveProperty('source');
    expect(response.media[0].url).toBe('/api/v1/catalog/media/10000000-0000-4000-8000-000000000001');
    expect(serialized).not.toContain(sentinel);
    expect(serialized).not.toContain('supplierName');
    expect(serialized).not.toContain('costRial');
  });

  it('does not return normalized/admin category fields from the public taxonomy endpoint', async () => {
    const prisma = {
      category: {
        findMany: vi.fn().mockResolvedValue([{
          id: '60000000-0000-4000-8000-000000000001',
          name: 'دستهٔ نمونه',
          slug: 'demo-category',
          description: 'دسته‌بندی ساختگی',
          normalizedName: sentinel,
          isActive: true,
          createdAt: new Date('2026-12-18T12:00:00.000Z'),
          parent: null,
          _count: { products: 1 },
        }]),
      },
    } as unknown as PrismaService;
    const response = await new CatalogService(prisma).listPublicCategories();

    expect(response.items[0]).toEqual({
      id: '60000000-0000-4000-8000-000000000001',
      name: 'دستهٔ نمونه',
      slug: 'demo-category',
      description: 'دسته‌بندی ساختگی',
      parent: null,
      productCount: 1,
    });
    expect(JSON.stringify(response)).not.toContain(sentinel);
  });

  it('keeps a stored price-history amount in Rial and exposes its exact Toman view with currency', async () => {
    const amountRial = 123_450n;
    const historyEntry = {
      id: '80000000-0000-4000-8000-000000000001',
      variantId: '30000000-0000-4000-8000-000000000002',
      version: 2,
      amountRial,
      currencyCode: 'IRR',
      validUntil: null,
      reason: 'Synthetic price review',
      source: 'admin-entry',
      actorId: '90000000-0000-4000-8000-000000000001',
      createdAt: new Date('2026-12-18T12:00:00.000Z'),
    };
    const record = adminPriceRecord(amountRial, [historyEntry]);
    const prisma = { product: { findUnique: vi.fn().mockResolvedValue(record) } } as unknown as PrismaService;
    const product = await new CatalogService(prisma).getAdminProduct(record.id);
    const variant = product.variants[0];

    expect(variant.price?.amount).toBe('123450');
    expect(variant.price?.currency).toBe('IRR');
    expect(variant.price?.display).toEqual({ amount: '12345', unit: 'TOMAN', exact: true, factor: { numerator: 1, denominator: 10 } });
    expect(variant.priceHistory[0].price?.amount).toBe('123450');
    expect(variant.priceHistory[0].price?.currency).toBe('IRR');
    expect(variant.priceHistory[0].price?.display.amount).toBe('12345');
    expect(variant.priceHistory[0].currency).toBe('IRR');
  });

  it('writes whole Toman price changes as exact Rial and explicit IRR history versions', async () => {
    const productId = '20000000-0000-4000-8000-000000000002';
    const variantId = '30000000-0000-4000-8000-000000000002';
    const actorId = '90000000-0000-4000-8000-000000000001';
    const amountRial = 123_450n;
    const record = adminPriceRecord(amountRial, [{
      id: '80000000-0000-4000-8000-000000000002',
      variantId,
      version: 3,
      amountRial,
      currencyCode: 'IRR',
      validUntil: null,
      reason: 'Synthetic price review',
      source: 'admin-entry',
      actorId,
      createdAt: new Date('2026-12-18T12:00:00.000Z'),
    }]);
    const transaction = {
      productVariant: {
        findFirst: vi.fn().mockResolvedValue({ id: variantId, productId, priceRial: 100_000n, priceCurrencyCode: 'IRR' }),
        update: vi.fn().mockResolvedValue({}),
        aggregate: vi.fn().mockResolvedValue({ _min: { priceRial: amountRial } }),
      },
      priceVersion: {
        aggregate: vi.fn().mockResolvedValue({ _max: { version: 2 } }),
        create: vi.fn().mockResolvedValue({}),
      },
      product: { update: vi.fn().mockResolvedValue({}) },
      auditEvent: { create: vi.fn().mockResolvedValue({}) },
    } as unknown as Prisma.TransactionClient;
    const prisma = {
      $transaction: vi.fn().mockImplementation((callback: (tx: Prisma.TransactionClient) => Promise<unknown>) => callback(transaction)),
      product: { findUnique: vi.fn().mockResolvedValue(record) },
    } as unknown as PrismaService;

    const result = await new CatalogService(prisma).changeVariantPrice(productId, variantId, {
      priceToman: '12345',
      reason: 'Synthetic price review',
    }, actorId);

    expect(transaction.productVariant.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: variantId },
      data: expect.objectContaining({ priceRial: amountRial, priceCurrencyCode: 'IRR' }),
    }));
    expect(transaction.priceVersion.create).toHaveBeenCalledWith({ data: expect.objectContaining({
      variantId,
      version: 3,
      amountRial,
      currencyCode: 'IRR',
      reason: 'Synthetic price review',
      source: 'admin-entry',
      actorId,
    }) });
    expect(result.variants[0].priceHistory[0].price?.amount).toBe('123450');
    expect(result.variants[0].priceHistory[0].currency).toBe('IRR');
  });

  it('validates integer and decimal enum option syntax before persistence', async () => {
    const service = new CatalogService({} as PrismaService);
    await expect(service.createSpecificationDefinition({
      key: 'ramGb',
      label: 'حافظهٔ رم',
      groupKey: 'memory',
      valueType: SpecificationValueType.INTEGER,
      enumOptions: ['16.0'],
    }, 'actor-id')).rejects.toThrow(BadRequestException);
    await expect(service.createSpecificationDefinition({
      key: 'screenInches',
      label: 'اندازهٔ نمایشگر',
      groupKey: 'display',
      valueType: SpecificationValueType.DECIMAL,
      enumOptions: ['15,6'],
    }, 'actor-id')).rejects.toThrow(BadRequestException);
  });
});
