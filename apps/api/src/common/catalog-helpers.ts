import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AdminRole, Prisma } from '@prisma/client';
import { normalizeDigits, normalizeSearch, slugify } from './normalization';
import { nonNegativeRialFromTomanQuery } from './money';

export interface RawCatalogQuery {
  [key: string]: string | string[] | undefined;
}

export interface ParsedCatalogQuery {
  q?: string;
  brand?: string;
  category?: string;
  minPriceRial?: bigint;
  maxPriceRial?: bigint;
  sort: 'newest' | 'price-asc' | 'price-desc' | 'title';
  page: number;
  pageSize: number;
  specifications: Record<string, string>;
}

export const PRODUCT_ADMIN_INCLUDE = {
  brand: true,
  category: true,
  variants: {
    orderBy: [{ isDefault: 'desc' as const }, { createdAt: 'asc' as const }],
    include: {
      specifications: {
        include: { definition: true },
        orderBy: { definition: { sortOrder: 'asc' as const } },
      },
      media: { orderBy: [{ isPrimary: 'desc' as const }, { sortOrder: 'asc' as const }] },
      priceHistory: { orderBy: { version: 'desc' as const }, take: 5 },
    },
  },
  media: { orderBy: [{ isPrimary: 'desc' as const }, { sortOrder: 'asc' as const }] },
} satisfies Prisma.ProductInclude;

export type AdminProductRecord = Prisma.ProductGetPayload<{ include: typeof PRODUCT_ADMIN_INCLUDE }>;

export const ADMIN_PERMISSIONS: Record<AdminRole, readonly string[]> = {
  CATALOG_VIEWER: ['catalog:read'],
  CATALOG_EDITOR: ['catalog:read', 'catalog:write', 'catalog:submit'],
  CATALOG_PRICE_MANAGER: ['catalog:read', 'catalog:price'],
  CATALOG_PUBLISHER: ['catalog:read', 'catalog:publish', 'catalog:archive'],
  SUPPLIER_MANAGER: ['supplier:read', 'supplier:write', 'supplier:cost:read', 'supplier:cost:write', 'supplier:stock:read', 'supplier:stock:write'],
  INVENTORY_VIEWER: ['inventory:read', 'supplier:stock:read'],
  INVENTORY_MANAGER: ['inventory:read', 'inventory:write', 'supplier:stock:read', 'supplier:stock:write', 'inventory:alerts:manage'],
  STORE_ADMIN: ['orders:read', 'orders:manage', 'customers:read', 'catalog:read', 'catalog:write', 'catalog:price', 'catalog:submit', 'catalog:publish', 'catalog:archive', 'catalog:manage-taxonomy', 'catalog:audit', 'supplier:read', 'supplier:write', 'supplier:cost:read', 'supplier:cost:write', 'supplier:stock:read', 'supplier:stock:write', 'inventory:read', 'inventory:write', 'inventory:alerts:manage', 'payments:read', 'refunds:read', 'refunds:manage', 'shipping:read', 'shipping:manage', 'after-sales:read', 'after-sales:manage'],
  ORDER_MANAGER: ['orders:read', 'orders:manage', 'customers:read', 'shipping:read', 'shipping:manage'],
  SUPPORT_AGENT: ['orders:read', 'customers:read', 'after-sales:read', 'after-sales:manage'],
  FINANCE_MANAGER: ['payments:read', 'refunds:read', 'refunds:manage'],
  OWNER: ['admin:owner', 'orders:read', 'orders:manage', 'customers:read', 'catalog:read', 'catalog:write', 'catalog:price', 'catalog:submit', 'catalog:publish', 'catalog:archive', 'catalog:manage-taxonomy', 'catalog:audit', 'supplier:read', 'supplier:write', 'supplier:cost:read', 'supplier:cost:write', 'supplier:stock:read', 'supplier:stock:write', 'inventory:read', 'inventory:write', 'inventory:alerts:manage', 'payments:read', 'refunds:read', 'refunds:manage', 'shipping:read', 'shipping:manage', 'after-sales:read', 'after-sales:manage'],
  ADMIN: ['orders:read', 'orders:manage', 'customers:read', 'catalog:read', 'catalog:write', 'supplier:read', 'supplier:write', 'inventory:read', 'inventory:write', 'payments:read', 'shipping:read', 'after-sales:read'],
  PRODUCT_MANAGER: ['catalog:read', 'catalog:write', 'catalog:price', 'catalog:submit', 'catalog:publish', 'catalog:archive', 'catalog:manage-taxonomy'],
};

export const slugOrNotFound = (slug: string | undefined, value: unknown): void => {
  if (!slug) throw new BadRequestException('A slug is required.');
  if (!value) throw new NotFoundException('The requested catalog record was not found.');
};

export function normalizeBrandName(name: string): string {
  return normalizeSearch(name);
}

export function normalizeCategoryName(name: string): string {
  return normalizeSearch(name);
}

export async function uniqueSlug(
  delegate: { findUnique(args: { where: { slug: string } }): Promise<{ slug: string } | null> },
  requestedSlug: string | undefined,
  source: string,
  exceptSlug?: string,
): Promise<string> {
  const base = slugify(requestedSlug?.trim() || source);
  let candidate = base;
  let suffix = 2;
  while (true) {
    const existing = await delegate.findUnique({ where: { slug: candidate } });
    if (!existing || existing.slug === exceptSlug) return candidate;
    candidate = `${base}-${suffix++}`;
    if (suffix > 10_000) throw new BadRequestException('Unable to allocate a unique catalog slug.');
  }
}

export function parseCatalogQuery(raw: RawCatalogQuery, allowedSpecKeys: Set<string>): ParsedCatalogQuery {
  const allowedFixed = new Set(['q', 'brand', 'category', 'minPriceToman', 'maxPriceToman', 'sort', 'page', 'pageSize']);
  const specs: Record<string, string> = {};
  for (const [key, rawValue] of Object.entries(raw)) {
    if (key.startsWith('spec_')) {
      const definitionKey = key.slice(5);
      if (!allowedSpecKeys.has(definitionKey)) throw new BadRequestException(`Unknown or non-filterable specification: ${definitionKey}`);
      if (Array.isArray(rawValue) || typeof rawValue !== 'string' || rawValue.length > 120) {
        throw new BadRequestException(`Specification filter ${definitionKey} must have one short value.`);
      }
      specs[definitionKey] = rawValue;
      continue;
    }
    if (!allowedFixed.has(key)) throw new BadRequestException(`Unsupported catalog query parameter: ${key}`);
  }
  const one = (key: string): string | undefined => {
    const value = raw[key];
    if (value === undefined) return undefined;
    if (Array.isArray(value) || typeof value !== 'string' || value.length > 500) {
      throw new BadRequestException(`Query parameter ${key} must have one short value.`);
    }
    return value.trim();
  };
  const parseInteger = (key: string, fallback: number, maximum: number): number => {
    const value = one(key);
    if (value === undefined || value === '') return fallback;
    const normalized = normalizeDigits(value);
    if (!/^\d{1,4}$/.test(normalized)) throw new BadRequestException(`${key} must be a whole number.`);
    const result = Number(normalized);
    if (!Number.isSafeInteger(result) || result < 1 || result > maximum) {
      throw new BadRequestException(`${key} must be between 1 and ${maximum}.`);
    }
    return result;
  };
  const parseMoney = (key: string): bigint | undefined => {
    const value = one(key);
    if (value === undefined || value === '') return undefined;
    return nonNegativeRialFromTomanQuery(value, key);
  };
  const sortValue = one('sort') ?? 'newest';
  const allowedSort = new Set(['newest', 'price-asc', 'price-desc', 'title']);
  if (!allowedSort.has(sortValue)) throw new BadRequestException('sort must be newest, price-asc, price-desc, or title.');
  const minPriceRial = parseMoney('minPriceToman');
  const maxPriceRial = parseMoney('maxPriceToman');
  if (minPriceRial !== undefined && maxPriceRial !== undefined && minPriceRial > maxPriceRial) {
    throw new BadRequestException('minPriceToman cannot exceed maxPriceToman.');
  }
  const q = one('q');
  const brand = one('brand');
  const category = one('category');
  return {
    q: q ? normalizeSearch(q).slice(0, 120) : undefined,
    brand: brand || undefined,
    category: category || undefined,
    minPriceRial,
    maxPriceRial,
    sort: sortValue as ParsedCatalogQuery['sort'],
    page: parseInteger('page', 1, 100_000),
    pageSize: parseInteger('pageSize', 12, 60),
    specifications: specs,
  };
}
