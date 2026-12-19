'use client';

import { useState } from 'react';
import Image from 'next/image';
import { LaptopArtwork } from '@/components/laptop-artwork';
import type { CatalogMedia } from '@/lib/types';

export function ProductGallery({ media, title }: { media: CatalogMedia[]; title: string }) {
  const [index,setIndex]=useState(0); const item=media[index] ?? media.find((x)=>x.isPrimary) ?? media[0];
  return <div className="customer-gallery"><LaptopArtwork media={item} title={title} variant="detail"/><div className="gallery-controls" aria-label="تصاویر محصول">{media.length>1? <><button type="button" aria-label="تصویر قبلی" onClick={()=>setIndex((i)=>(i-1+media.length)%media.length)}>→</button><span aria-live="polite">تصویر {index+1} از {media.length}</span><button type="button" aria-label="تصویر بعدی" onClick={()=>setIndex((i)=>(i+1)%media.length)}>←</button></>:<span>{item ? item.alt : 'تصویر ثبت نشده'}</span>}</div>{media.length>1?<div className="gallery-thumbnails">{media.map((image,i)=><button type="button" key={`${image.url}-${i}`} aria-label={`نمایش تصویر ${i+1}`} aria-pressed={index===i} onClick={()=>setIndex(i)}><Image src={image.url} alt="" width={64} height={48} unoptimized loading="lazy"/></button>)}</div>:null}</div>;
}
