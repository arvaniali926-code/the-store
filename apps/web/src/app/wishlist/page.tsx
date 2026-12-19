'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ProductCard } from '@/components/product-card';
import type { PublicProduct } from '@/lib/types';
import { getPublicProductsBySlug } from '@/lib/public-product-client';
import { FAVORITES_KEY, readSlugs, STOREFRONT_EVENT, writeSlugs } from '@/lib/guest-store';

export default function WishlistPage() {
  const [slugs, setSlugs] = useState<string[]>([]); const [products, setProducts] = useState<PublicProduct[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState(false);
  useEffect(() => { const sync=()=>setSlugs(readSlugs(FAVORITES_KEY)); sync(); window.addEventListener('storage',sync); window.addEventListener(STOREFRONT_EVENT,sync); return ()=>{window.removeEventListener('storage',sync);window.removeEventListener(STOREFRONT_EVENT,sync);}; },[]);
  useEffect(() => { let cancelled=false; if (!slugs.length) { setProducts([]); setError(false); setLoading(false); return ()=>{cancelled=true;}; } setLoading(true); getPublicProductsBySlug(slugs).then((r)=>{if(!cancelled)setProducts(r.products);}).catch(()=>{if(!cancelled)setError(true);}).finally(()=>{if(!cancelled)setLoading(false);}); return()=>{cancelled=true;}; },[slugs]);
  const missing=slugs.filter((slug)=>!products.some((p)=>p.slug===slug));
  return <div className="shell page-shell"><header className="page-heading"><div><span className="eyebrow">فهرست مهمان</span><h1>علاقه‌مندی‌ها</h1><p>فقط شناسهٔ محصولات در مرورگر ذخیره می‌شود؛ قیمت و وضعیت تازه از API عمومی خوانده می‌شوند.</p></div></header>
    {loading ? <p role="status" className="admin-state">در حال به‌روزرسانی اطلاعات محصولات…</p> : error ? <div className="empty-state" role="alert"><h2>بارگذاری فهرست ممکن نشد.</h2><button className="button button-outline" onClick={()=>setSlugs([...slugs])}>تلاش دوباره</button></div> : products.length ? <><div className="product-grid">{products.map((p,i)=><ProductCard product={p} index={i} key={p.slug}/>)}</div>{missing.length ? <p className="admin-muted" role="status">{missing.length} محصول دیگر در کاتالوگ عمومی موجود نیست و جزئیات قدیمی آن نمایش داده نمی‌شود. <button className="button-link" onClick={()=>writeSlugs(FAVORITES_KEY,slugs.filter((slug)=>!missing.includes(slug)))}>حذف موارد ناموجود</button></p>:null}<button className="button button-outline" onClick={()=>writeSlugs(FAVORITES_KEY,[])}>پاک‌کردن علاقه‌مندی‌ها</button></> : <div className="empty-state"><h2>{missing.length ? 'محصول انتخاب‌شده دیگر در کاتالوگ عمومی نیست.' : 'هنوز محصولی ذخیره نکرده‌اید.'}</h2><p>اطلاعات محصول حذف‌شده یا منتشرنشده از حافظهٔ مرورگر بازسازی نمی‌شود.</p><Link className="button button-primary" href="/catalog">مرور لپ‌تاپ‌ها</Link>{missing.length ? <button className="button button-outline" onClick={()=>writeSlugs(FAVORITES_KEY,[])}>پاک‌کردن موارد ناموجود</button>:null}</div>}
  </div>;
}
