'use client';

import type { PublicProduct } from './types';

export async function getPublicProductsBySlug(slugs: string[]): Promise<{ products: PublicProduct[]; missing: string[] }> {
  const values = await Promise.all(slugs.map(async (slug) => {
    const response = await fetch(`/api/v1/catalog/products/${encodeURIComponent(slug)}`, { headers: { accept: 'application/json' }, cache: 'no-store' });
    if (response.status === 404) return { slug, product: null };
    if (!response.ok) throw new Error('Catalog unavailable');
    return { slug, product: await response.json() as PublicProduct };
  }));
  return { products: values.flatMap((item) => item.product ? [item.product] : []), missing: values.filter((item) => !item.product).map((item) => item.slug) };
}
