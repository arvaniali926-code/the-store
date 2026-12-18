import Image from 'next/image';
import type { CatalogMedia } from '@/lib/types';

interface LaptopArtworkProps {
  media?: CatalogMedia | null;
  title: string;
  variant?: 'card' | 'hero' | 'detail' | 'small';
  tone?: number;
}

export function LaptopArtwork({ media, title, variant = 'card', tone = 0 }: LaptopArtworkProps) {
  if (media) {
    return <div className={`laptop-art laptop-art-${variant} art-image`}>
      <Image src={media.url} alt={media.alt || `تصویرسازی ${title}`} width={media.width} height={media.height} unoptimized priority={variant === 'hero' || variant === 'detail'} />
    </div>;
  }
  return <div className={`laptop-art laptop-art-${variant} art-tone-${tone % 4}`} role="img" aria-label={`تصویرسازی ساختگی لپ‌تاپ ${title}`}>
    <span className="art-chip">تصویرسازی نمونه</span>
    <span className="art-glow" aria-hidden="true" />
    <span className="device-shadow" aria-hidden="true" />
    <span className="device-screen" aria-hidden="true"><span className="screen-orb" /><span className="screen-lines"><i /><i /><i /></span></span>
    <span className="device-hinge" aria-hidden="true" />
    <span className="device-base" aria-hidden="true"><i /></span>
  </div>;
}
