import 'server-only';
import type { ProductListResponse, PublicBrand, PublicCategory, PublicProduct, SpecificationFiltersResponse } from './types';
export { hasCatalogDataError } from './catalog-status';

const API_ORIGIN = process.env.API_INTERNAL_ORIGIN ?? 'http://127.0.0.1:3001';
const EMPTY_LIST: ProductListResponse = {
  items: [],
  pagination: { page: 1, pageSize: 12, total: 0, totalPages: 0 },
};

async function getJson<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(new URL(`/api/v1${path}`, API_ORIGIN), {
      method: 'GET',
      cache: 'no-store',
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(3_000),
    });
    if (!response.ok) return null;
    return await response.json() as T;
  } catch {
    return null;
  }
}

export async function getProducts(query = ''): Promise<ProductListResponse> {
  const suffix = query ? `?${query}` : '';
  const response = await getJson<ProductListResponse>(`/catalog/products${suffix}`);
  return response ?? {
    ...EMPTY_LIST,
    serviceUnavailable: true,
    dataNotice: 'سرویس کاتالوگ در دسترس نیست؛ اجرای API و دمو محلی را بررسی کنید.',
  };
}

export async function getProduct(slug: string): Promise<PublicProduct | null> {
  return getJson<PublicProduct>(`/catalog/products/${encodeURIComponent(slug)}`);
}

export async function getBrands(): Promise<PublicBrand[]> {
  return (await getJson<{ items: PublicBrand[] }>('/catalog/brands'))?.items ?? [];
}

export async function getCategories(): Promise<PublicCategory[]> {
  return (await getJson<{ items: PublicCategory[] }>('/catalog/categories'))?.items ?? [];
}

export async function getSpecificationFilters(category?: string): Promise<SpecificationFiltersResponse> {
  const suffix = category ? `?category=${encodeURIComponent(category)}` : '';
  return await getJson<SpecificationFiltersResponse>(`/catalog/filters${suffix}`) ?? { items: [] };
}
