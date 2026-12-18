import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LaptopArtwork } from '@/components/laptop-artwork';
import { ProductCard } from '@/components/product-card';
import { getProduct, getProducts } from '@/lib/api';
import { formatAvailability, formatSpecification, formatToman, priceRangeLabel } from '@/lib/format';

export const dynamic = 'force-dynamic';

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: 'محصول نمونه پیدا نشد' };
  return { title: product.seo.title, description: product.seo.description, robots: { index: false, follow: false } };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const [product, related] = await Promise.all([getProduct(slug), getProducts('pageSize=4&sort=newest')]);
  if (!product) notFound();
  const variant = product.variants.find((item) => item.isDefault) ?? product.variants[0];
  const price = product.priceRange ? priceRangeLabel(product.priceRange.min, product.priceRange.max) : formatToman(variant?.price);
  const grouped = new Map<string, typeof variant.specifications>();
  for (const spec of variant?.specifications ?? []) grouped.set(spec.group, [...(grouped.get(spec.group) ?? []), spec]);
  const primaryMedia = product.media.find((item) => item.isPrimary) ?? product.media[0];
  const relatedProducts = related.items.filter((item) => item.slug !== product.slug).slice(0, 3);
  return <div className="shell page-shell">
    <nav className="breadcrumbs" aria-label="مسیر صفحه"><Link href="/">خانه</Link><span aria-hidden="true">/</span><Link href="/catalog">کاتالوگ نمونه</Link><span aria-hidden="true">/</span><span aria-current="page">{product.title}</span></nav>
    <article className="product-detail">
      <div className="detail-media-column"><LaptopArtwork media={primaryMedia} title={product.title} variant="detail" /><p className="media-caption">تصویرسازی ساختگی؛ عکس محصول واقعی نیست.</p></div>
      <div className="detail-copy-column">
        <div className="product-meta"><Link href={`/brands/${encodeURIComponent(product.brand.slug)}`}>{product.brand.name}</Link><Link href={`/categories/${encodeURIComponent(product.category.slug)}`}>{product.category.name}</Link></div>
        <h1>{product.title}</h1><p className="model-name">مدل نمایشی: {product.modelName}</p>
        <p className="detail-description">{product.shortDescription}</p>
        <div className="price-panel"><div><span>قیمت نمونه</span><strong>{price}</strong><small>دفتر دقیق IRR؛ تبدیل صریح ۱ تومان = ۱۰ ریال</small></div><span className="sample-badge">ساختگی</span></div>
        <div className="publication-note"><strong>فقط اطلاعات کاتالوگ</strong><p>انتشار به‌معنی موجودی، رزرو، قابلیت خرید یا تأیید قیمت در بازار نیست.</p></div>
        <div className={`detail-availability availability-${(variant?.availability ?? product.availability).toLowerCase()}`}><span>وضعیت محاسبه‌شدهٔ دسترسی</span><strong>{formatAvailability(variant?.availability ?? product.availability)}</strong><small>موجودی تأمین‌کننده وارد موجودی فیزیکی نمی‌شود؛ دادهٔ کهنه یا تأییدنشده قطعیت نمی‌دهد.</small></div>
        <p className="data-warning">{product.dataNotice}</p>
        <dl className="quick-specs">{(variant?.specifications ?? []).slice(0, 4).map((spec) => <div key={spec.key}><dt>{spec.label}</dt><dd>{formatSpecification(spec.key, spec.value, spec.unit)}</dd></div>)}</dl>
        <span className="variant-label">پیکربندی نمونه: {variant?.label ?? 'مشخص نشده'}</span>
      </div>
    </article>
    <section className="spec-section" aria-labelledby="spec-title"><div className="spec-heading"><span className="eyebrow">اطلاعات فنی ساختگی</span><h2 id="spec-title">مشخصات ثبت‌شده</h2><p>مقدار غایب به‌صورت «ثبت نشده» نشان داده می‌شود؛ صفر یا مقدار حدسی تولید نمی‌شود.</p></div>
      <div className="spec-groups">{[...grouped.entries()].map(([group, specs]) => <section className="spec-group" key={group}><h3>{group === 'memory' ? 'حافظه' : group === 'display' ? 'نمایشگر' : group === 'graphics' ? 'گرافیک' : group === 'performance' ? 'پردازنده' : group}</h3><dl>{specs.map((spec) => <div className="spec-row" key={spec.key}><dt>{spec.label}</dt><dd>{formatSpecification(spec.key, spec.value, spec.unit)}{spec.verified ? <span className="verified-note">بررسی‌شده</span> : <span className="unverified-note">تأییدنشده · نمونه</span>}</dd></div>)}</dl></section>)}</div>
    </section>
    <aside className="sample-callout"><strong>دربارهٔ این صفحه</strong><p>نام محصول، ویژگی‌ها، تصویر و قیمت برای آزمون کاتالوگ تولید شده‌اند و خرید یا مقایسهٔ واقعی را پشتیبانی نمی‌کنند.</p></aside>
    {relatedProducts.length ? <section className="featured-section"><div className="section-heading section-heading-inline"><div><span className="eyebrow">مدل‌های ساختگی</span><h2>سایر رکوردهای نمونه</h2></div><Link className="text-link" href="/catalog">همهٔ مدل‌ها <span aria-hidden="true">←</span></Link></div><div className="product-grid">{relatedProducts.map((item, index) => <ProductCard product={item} index={index} key={item.slug} />)}</div></section> : null}
  </div>;
}
