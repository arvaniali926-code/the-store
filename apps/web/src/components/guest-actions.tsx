'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { COMPARE_KEY, COMPARE_LIMIT, FAVORITES_KEY, readSlugs, STOREFRONT_EVENT, writeSlugs } from '@/lib/guest-store';

function useSlugs(key: string) {
  const [slugs, setSlugs] = useState<string[]>([]);
  useEffect(() => {
    const refresh = () => setSlugs(readSlugs(key));
    refresh(); window.addEventListener('storage', refresh); window.addEventListener(STOREFRONT_EVENT, refresh);
    return () => { window.removeEventListener('storage', refresh); window.removeEventListener(STOREFRONT_EVENT, refresh); };
  }, [key]);
  return slugs;
}

export function FavoriteButton({ slug, compact = false }: { slug: string; compact?: boolean }) {
  const favorites = useSlugs(FAVORITES_KEY); const [accountSlugs,setAccountSlugs]=useState<string[]>([]);const selected = favorites.includes(slug)||accountSlugs.includes(slug);
  useEffect(()=>{if(!document.cookie.includes('store_customer_csrf='))return;fetch('/api/v1/customer/wishlist',{credentials:'same-origin'}).then(r=>r.ok?r.json():[]).then((items:any[])=>setAccountSlugs(items.map(i=>i.product.slug))).catch(()=>undefined)},[]);
  const toggle=async()=>{const csrf=document.cookie.split('; ').find(c=>c.startsWith('store_customer_csrf='))?.split('=').slice(1).join('=');if(csrf){const adding=!selected;const r=await fetch(`/api/v1/customer/wishlist/${encodeURIComponent(slug)}`,{method:adding?'POST':'DELETE',credentials:'same-origin',headers:{'x-csrf-token':decodeURIComponent(csrf)}});if(r.ok)setAccountSlugs(adding?[...accountSlugs,slug]:accountSlugs.filter(s=>s!==slug));return}writeSlugs(FAVORITES_KEY, selected ? favorites.filter((item) => item !== slug) : [...favorites, slug])};
  return <button type="button" className="guest-toggle" aria-pressed={selected} onClick={()=>void toggle()}>
    <span aria-hidden="true">{selected ? '♥' : '♡'}</span>{compact ? <span className="sr-only">{selected ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'}</span> : selected ? 'ذخیره‌شده' : 'علاقه‌مندی'}
  </button>;
}

export function CompareButton({ slug }: { slug: string }) {
  const compare = useSlugs(COMPARE_KEY); const selected = compare.includes(slug);
  return <button type="button" className="guest-toggle" aria-pressed={selected} onClick={() => {
    if (!selected && compare.length >= COMPARE_LIMIT) { window.alert(`حداکثر ${COMPARE_LIMIT} محصول را می‌توان مقایسه کرد.`); return; }
    writeSlugs(COMPARE_KEY, selected ? compare.filter((item) => item !== slug) : [...compare, slug]);
  }}>{selected ? '✓ در مقایسه' : '⇄ مقایسه'}</button>;
}

export function GuestHeaderActions() {
  const favorites = useSlugs(FAVORITES_KEY); const compare = useSlugs(COMPARE_KEY);
  return <div className="storefront-shortcuts" aria-label="ابزارهای انتخاب">
    <Link href="/compare" aria-label={`مقایسه، ${compare.length} محصول`}><span aria-hidden="true">⇄</span><span className="shortcut-label">مقایسه</span><b>{compare.length}</b></Link>
    <Link href="/wishlist" aria-label={`علاقه‌مندی، ${favorites.length} محصول`}><span aria-hidden="true">♡</span><span className="shortcut-label">ذخیره‌ها</span><b>{favorites.length}</b></Link>
    <Link className="header-account-shortcut" href="/account/login"><span aria-hidden="true">⌂</span><span className="shortcut-label">حساب</span></Link>
    <Link className="header-cart-shortcut" href="/cart"><span aria-hidden="true">▱</span><span className="shortcut-label">سبد</span></Link>
  </div>;
}
