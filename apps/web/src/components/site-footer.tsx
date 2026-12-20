import Link from 'next/link';
import { STORE_NAME } from '@/lib/store-config';

export function SiteFooter() {
  return <footer className="site-footer">
    <div className="shell footer-grid">
      <div className="footer-identity"><span className="brand-mark" aria-hidden="true">+</span><div><strong>{STORE_NAME}</strong><p>کاتالوگ محصول برای بررسی دقیق‌تر مشخصات و پیکربندی‌ها.</p></div></div>
      <div className="footer-links"><strong>کاوش</strong><Link href="/catalog">همهٔ لپ‌تاپ‌ها</Link><Link href="/compare">مقایسه</Link><Link href="/wishlist">علاقه‌مندی‌ها</Link></div>
      <div className="footer-links"><strong>دسترسی</strong><Link href="/account/login">ورود مشتری</Link><Link href="/admin/login">ورود مدیریت</Link><a href="/api/docs" target="_blank" rel="noreferrer">مستندات API</a></div>
    </div>
    <div className="shell footer-bottom"><span>وضعیت موجودی نامعلوم یا stale به‌عنوان موجودی قطعی نمایش داده نمی‌شود.</span><span>فهرست مقایسه و علاقه‌مندی برای همین مرورگر است.</span></div>
  </footer>;
}
