import type { MetadataRoute } from 'next';
import { getProducts } from '@/lib/api';

export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  const first = await getProducts('page=1&pageSize=60&sort=newest');
  const rest = await Promise.all(Array.from({length:Math.max(0,first.pagination.totalPages-1)},(_,i)=>getProducts(`page=${i+2}&pageSize=60&sort=newest`)));
  const products = [first,...rest].flatMap(result=>result.items);
  return [
    { url: new URL('/', origin).toString(), changeFrequency: 'daily', priority: 1 },
    { url: new URL('/catalog', origin).toString(), changeFrequency: 'daily', priority: .9 },
    ...products.map((product)=>({url:new URL(`/products/${encodeURIComponent(product.slug)}`,origin).toString(), ...(product.publishedAt?{lastModified:new Date(product.publishedAt)}:{}), changeFrequency:'weekly' as const, priority:.8})),
  ];
}
