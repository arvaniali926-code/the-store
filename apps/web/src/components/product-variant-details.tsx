'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { CompareButton, FavoriteButton } from '@/components/guest-actions';
import { AddToCart } from '@/components/add-to-cart';
import { formatAvailability, formatSpecification, formatToman } from '@/lib/format';
import type { PublicProduct, PublicVariant } from '@/lib/types';

const groups: Record<string,string> = { performance:'پردازنده و عملکرد', graphics:'پردازندهٔ گرافیکی', memory:'حافظه', display:'نمایشگر', physical:'بدنه و باتری', connectivity:'ارتباطات', other:'سایر مشخصات' };
export function ProductVariantDetails({ product }: { product: PublicProduct }) {
  const initial = Math.max(0, product.variants.findIndex(v=>v.isDefault)); const [index,setIndex]=useState(initial); const variant=product.variants[index];
  const grouped=useMemo(()=>{const result=new Map<string,PublicVariant['specifications']>();for(const spec of variant?.specifications??[]){const name=groups[spec.group]??spec.group;result.set(name,[...(result.get(name)??[]),spec]);}return [...result.entries()];},[variant]);
  if (!variant) return <p className="empty-state">اطلاعات پیکربندی در دسترس نیست.</p>;
  return <>
    {product.variants.length>1?<label className="variant-select"><span>پیکربندی محصول</span><select value={index} onChange={e=>setIndex(Number(e.target.value))}>{product.variants.map((v,i)=><option key={`${v.label}-${i}`} value={i}>{v.label}{v.partNumber?` · ${v.partNumber}`:''}</option>)}</select></label>:<p className="variant-label">پیکربندی: {variant.label}{variant.partNumber?` · ${variant.partNumber}`:''}</p>}
    <div className="price-panel"><div><span>قیمت کاتالوگ</span><strong>{formatToman(variant.price)}</strong><small>مبلغ دقیق؛ واحد نمایشی تومان</small></div></div>
    <div className={`detail-availability availability-${variant.availability.toLowerCase()}`}><span>وضعیت دسترسی</span><strong>{formatAvailability(variant.availability)}</strong><small>فقط موجودی فیزیکی تأییدشده قطعی است؛ دادهٔ stale یا نامعلوم وعدهٔ فروش نیست.</small></div>
    <AddToCart variantId={variant.id} available={variant.availability === 'READY_TO_SHIP'} />
    <p className="data-warning">{product.dataNotice}</p>
    <div className="quick-specs">{variant.specifications.slice(0,4).map(s=><div key={s.key}><span>{s.label}</span><strong>{formatSpecification(s.key,s.value,s.unit)}</strong></div>)}</div>
    <div className="detail-selection-actions"><FavoriteButton slug={product.slug}/><CompareButton slug={product.slug}/><Link className="button button-outline" href="/compare">مشاهدهٔ مقایسه</Link></div>
    <section className="spec-section" aria-labelledby="spec-title"><div className="spec-heading"><span className="eyebrow">پیکربندی {variant.label}</span><h2 id="spec-title">مشخصات فنی</h2><p>موارد غایب به‌صورت ثبت‌نشده نمایش داده می‌شوند و مقدار حدسی جایگزین نمی‌شود.</p></div>
      {grouped.length?<div className="spec-groups">{grouped.map(([group,specs])=><section className="spec-group" key={group}><h3>{group}</h3><dl>{specs.map(spec=><div className="spec-row" key={spec.key}><dt>{spec.label}</dt><dd>{formatSpecification(spec.key,spec.value,spec.unit)}<span className={spec.verified?'verified-note':'unverified-note'}>{spec.verified?'تأییدشده':'تأییدنشده'}</span></dd></div>)}</dl></section>)}</div>:<p className="empty-state">مشخصاتی برای این پیکربندی ثبت نشده است.</p>}
    </section>
  </>;
}
