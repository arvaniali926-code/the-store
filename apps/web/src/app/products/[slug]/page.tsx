import type { Metadata } from 'next';
import { cache } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ProductGallery } from '@/components/product-gallery';
import { ProductVariantDetails } from '@/components/product-variant-details';
import { getProduct } from '@/lib/api';
import type { PublicProduct } from '@/lib/types';

export const dynamic = 'force-dynamic';
type PageProps = { params: Promise<{ slug: string }> };
const readProduct = cache((slug: string) => getProduct(slug));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params; const product = await readProduct(slug);
  if (!product) return { title: 'محصول پیدا نشد', robots: { index: false, follow: false } };
  const canonical = `/products/${encodeURIComponent(product.slug)}`;
  return { title: product.seo.title, description: product.seo.description, alternates: { canonical }, openGraph: { title: product.seo.title, description: product.seo.description, type: 'website', url: canonical }, robots: { index: false, follow: true } };
}

function structuredProduct(product: PublicProduct) {
  const variant = product.variants.find((item) => item.isDefault) ?? product.variants[0];
  const availability = variant ? ({ READY_TO_SHIP:'https://schema.org/InStock', OUT_OF_STOCK:'https://schema.org/OutOfStock' } as Record<string,string>)[variant.availability] : undefined;
  return { '@context':'https://schema.org', '@type':'Product', name:product.title, description:product.seo.description, ...(variant?.partNumber ? { sku:variant.partNumber } : {}), brand:{'@type':'Brand',name:product.brand.name}, category:product.category.name, ...(product.media.length?{image:product.media.map((item)=>item.url)}:{}), ...(variant?.price?{offers:{'@type':'Offer',priceCurrency:'IRR',price:variant.price.amount,...(availability?{availability}:{}),url:`${process.env.NEXT_PUBLIC_SITE_URL??'http://localhost:3000'}/products/${encodeURIComponent(product.slug)}`}}:{}) };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params; const product = await readProduct(slug); if (!product) notFound();
  return <div className="shell page-shell">
    <nav className="breadcrumbs" aria-label="مسیر صفحه"><Link href="/">خانه</Link><span aria-hidden="true">/</span><Link href="/catalog">همهٔ لپ‌تاپ‌ها</Link><span aria-hidden="true">/</span><span aria-current="page">{product.title}</span></nav>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(structuredProduct(product)).replace(/</g,'\\u003c')}} />
    <article className="product-detail">
      <div className="detail-media-column"><ProductGallery media={product.media} title={product.title}/><p className="media-caption">{product.media.find((item)=>item.isPrimary)?.alt ?? product.media[0]?.alt ?? 'تصویری برای این محصول ثبت نشده است.'}</p></div>
      <div className="detail-copy-column"><div className="product-meta"><Link href={`/brands/${encodeURIComponent(product.brand.slug)}`}>{product.brand.name}</Link><Link href={`/categories/${encodeURIComponent(product.category.slug)}`}>{product.category.name}</Link></div><h1>{product.title}</h1><p className="model-name">مدل: <bdi>{product.modelName}</bdi></p><p className="detail-description">{product.shortDescription}</p><ProductVariantDetails product={product}/></div>
    </article>
    {product.description?<section className="spec-section"><h2>دربارهٔ محصول</h2><p>{product.description}</p></section>:null}
    <aside className="sample-callout"><strong>یادداشت کاتالوگ</strong><p>{product.dataNotice}</p></aside>
  </div>;
}
