import Link from 'next/link';
import { formatAvailability, formatSpecification, formatToman, priceRangeLabel } from '@/lib/format';
import type { PublicProduct } from '@/lib/types';
import { LaptopArtwork } from './laptop-artwork';
import { CompareButton, FavoriteButton } from './guest-actions';

export function ProductCard({ product, index = 0 }: { product: PublicProduct; index?: number }) {
  const variant = product.variants.find((item) => item.isDefault) ?? product.variants[0];
  const price = product.priceRange
    ? priceRangeLabel(product.priceRange.min, product.priceRange.max)
    : formatToman(variant?.price);
  const specs = (variant?.specifications ?? []).slice(0, 3);
  return <article className="product-card">
    <Link href={`/products/${encodeURIComponent(product.slug)}`} className="product-card-image-link" aria-label={`دیدن جزئیات ${product.title}`}>
      <LaptopArtwork media={product.media.find((item) => item.isPrimary) ?? product.media[0]} title={product.title} tone={index} />
      <span className="sample-badge">اطلاعات آزمایشی</span>
    </Link>
    <div className="product-card-body">
      <div className="product-meta"><Link href={`/brands/${encodeURIComponent(product.brand.slug)}`}>{product.brand.name}</Link><Link href={`/categories/${encodeURIComponent(product.category.slug)}`}>{product.category.name}</Link></div>
      <h2><Link href={`/products/${encodeURIComponent(product.slug)}`}>{product.title}</Link></h2>
      <p className="product-copy">{product.shortDescription}</p>
      <div className="spec-chip-row" aria-label="چند مشخصهٔ ثبت‌شده">
        {specs.length ? specs.map((spec) => <span className="spec-chip" key={spec.key}>{spec.label}: {formatSpecification(spec.key, spec.value, spec.unit)}</span>) : <span className="spec-chip">مشخصات ثبت نشده</span>}
      </div>
      <div className="product-card-bottom">
        <div><span className="price-label">قیمت</span><strong>{price}</strong></div>
        <span className="exact-mark" aria-label="مبلغ دقیق؛ مقدار ساختگی">IRR → تومان</span>
      </div>
      <span className={`availability-public availability-${product.availability.toLowerCase()}`}>{formatAvailability(product.availability)}</span>
      <p className="product-footnote">گزارش کهنه یا نامعلوم هرگز به‌عنوان قطعیت عرضه نمی‌شود.</p>
      <div className="guest-product-actions"><FavoriteButton slug={product.slug} compact /><CompareButton slug={product.slug} /></div>
      <Link className="button button-outline product-link" href={`/products/${encodeURIComponent(product.slug)}`}>مشاهده مشخصات <span aria-hidden="true">←</span></Link>
    </div>
  </article>;
}
