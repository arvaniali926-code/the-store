'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ProductCard } from '@/components/product-card';
import { LaptopArtwork } from '@/components/laptop-artwork';
import { formatAvailability, formatSpecification, formatToman, priceRangeLabel } from '@/lib/format';
import type { PublicProduct } from '@/lib/types';
import { getPublicProductsBySlug } from '@/lib/public-product-client';
import { COMPARE_KEY, readSlugs, STOREFRONT_EVENT, writeSlugs } from '@/lib/guest-store';

export default function ComparePage() {
  const [slugs, setSlugs] = useState<string[]>([]); const [urlReady,setUrlReady]=useState(false); const [products, setProducts] = useState<PublicProduct[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState(false);
  useEffect(() => { const sync = () => { const fromUrl = new URLSearchParams(window.location.search).get('products'); setSlugs(fromUrl ? [...new Set(fromUrl.split(',').filter(Boolean))].slice(0,4) : readSlugs(COMPARE_KEY)); }; sync(); setUrlReady(true); window.addEventListener('storage', sync); window.addEventListener(STOREFRONT_EVENT, sync); window.addEventListener('popstate',sync); return () => { window.removeEventListener('storage', sync); window.removeEventListener(STOREFRONT_EVENT, sync); window.removeEventListener('popstate',sync); }; }, []);
  useEffect(() => { if (!urlReady) return; const url = new URL(window.location.href); if (slugs.length) url.searchParams.set('products',slugs.join(',')); else url.searchParams.delete('products'); window.history.replaceState({},'',`${url.pathname}${url.search}${url.hash}`); },[slugs]);
  useEffect(() => { let cancelled = false; if (!slugs.length) { setProducts([]); setError(false); setLoading(false); return () => { cancelled = true; }; } setLoading(true); getPublicProductsBySlug(slugs).then((result) => { if (cancelled) return; setProducts(result.products); }).catch(() => setError(true)).finally(() => { if (!cancelled) setLoading(false); }); return () => { cancelled = true; }; }, [slugs]);
  const missing = slugs.filter((slug) => !products.some((product) => product.slug === slug));
  const allSpecs = [...new Map(products.flatMap((p) => (p.variants.find((v) => v.isDefault) ?? p.variants[0])?.specifications ?? []).map((spec) => [spec.key, spec])).values()];
  return <div className="shell page-shell"><header className="page-heading"><div><span className="eyebrow">انتخاب لپ‌تاپ</span><h1>مقایسهٔ محصولات</h1><p>مقایسهٔ مهمان در مرورگر شما ذخیره می‌شود؛ حداکثر ۴ محصول.</p></div><Link className="button button-outline" href="/catalog">افزودن از کاتالوگ</Link></header>
    {loading ? <p role="status" className="admin-state">در حال دریافت اطلاعات عمومی محصولات…</p> : error ? <div className="empty-state" role="alert"><h2>دریافت مقایسه ممکن نشد.</h2><button className="button button-outline" onClick={() => setSlugs([...slugs])}>تلاش دوباره</button></div> : !products.length ? <div className="empty-state"><h2>هنوز محصولی برای مقایسه انتخاب نشده است.</h2><Link className="button button-primary" href="/catalog">مرور لپ‌تاپ‌ها</Link></div> : <>
      {missing.length ? <p className="admin-muted" role="status">{missing.length} انتخاب دیگر در کاتالوگ منتشرشده موجود نیست و اطلاعات ذخیره‌شدهٔ قدیمی نمایش داده نمی‌شود. <button className="button-link" onClick={()=>writeSlugs(COMPARE_KEY,slugs.filter((slug)=>!missing.includes(slug)))}>حذف موارد ناموجود</button></p>:null}
      {products.length < 2 ? <p className="admin-muted">برای مقایسهٔ تفاوت‌ها دست‌کم دو محصول اضافه کنید.</p> : null}
      <div className="compare-grid" style={{'--compare-count': products.length} as React.CSSProperties}>{products.map((p, i) => { const v = p.variants.find((x) => x.isDefault) ?? p.variants[0]; return <article className="compare-product" key={p.slug}><button className="remove-compare" aria-label={`حذف ${p.title} از مقایسه`} onClick={() => writeSlugs(COMPARE_KEY, slugs.filter((s) => s !== p.slug))}>حذف ×</button><LaptopArtwork media={p.media.find((m) => m.isPrimary) ?? p.media[0]} title={p.title} tone={i}/><Link href={`/products/${p.slug}`}><h2>{p.title}</h2></Link><p>{p.brand.name} · {p.category.name}</p><strong>{p.priceRange ? priceRangeLabel(p.priceRange.min, p.priceRange.max) : formatToman(v?.price)}</strong><div className={`availability-public availability-${p.availability.toLowerCase()}`}>{formatAvailability(p.availability)}</div></article>; })}</div>
      <div className="compare-specs" role="region" aria-label="جدول مقایسه مشخصات" tabIndex={0}><table><thead><tr><th scope="col">مشخصه</th>{products.map((p) => <th scope="col" key={p.slug}>{p.title}</th>)}</tr></thead><tbody>{allSpecs.map((spec) => { const values = products.map((p) => { const v=p.variants.find((x)=>x.isDefault)??p.variants[0]; return v?.specifications.find((s)=>s.key===spec.key); }); const distinct = new Set(values.map((x)=>x?.value ?? '∅')).size > 1; return <tr className={distinct ? 'compare-different' : ''} key={spec.key}><th scope="row">{spec.label}</th>{values.map((s,i)=><td key={products[i].slug}>{formatSpecification(spec.key,s?.value ?? null,s?.unit ?? spec.unit)}{!s ? <small>ثبت نشده</small> : null}</td>)}</tr>; })}</tbody></table></div>
      <button className="button button-outline" onClick={() => writeSlugs(COMPARE_KEY, [])}>پاک‌کردن فهرست مقایسه</button>
    </>}
  </div>;
}
