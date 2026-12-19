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
  const favorites = useSlugs(FAVORITES_KEY); const selected = favorites.includes(slug);
  return <button type="button" className="guest-toggle" aria-pressed={selected} onClick={() => writeSlugs(FAVORITES_KEY, selected ? favorites.filter((item) => item !== slug) : [...favorites, slug])}>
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
    <Link href="/compare" aria-label={`⇄ مقایسه، ${compare.length} محصول`}>⇄ مقایسه <b>{compare.length}</b></Link>
    <Link href="/wishlist" aria-label={`♡ علاقه‌مندی، ${favorites.length} محصول`}>♡ علاقه‌مندی <b>{favorites.length}</b></Link>
  </div>;
}
