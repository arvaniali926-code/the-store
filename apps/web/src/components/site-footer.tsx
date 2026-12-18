import Link from 'next/link';

export function SiteFooter() {
  return <footer className="site-footer">
    <div className="shell footer-grid">
      <div className="footer-identity"><span className="brand-mark" aria-hidden="true">+</span><div><strong>فروشگاه لپ‌تاپ · نمونه</strong><p>هویت و داده‌های این مرحله ساختگی‌اند. هیچ محصول یا قیمت واقعی ارائه نمی‌شود.</p></div></div>
      <div className="footer-links"><strong>کاوش</strong><Link href="/catalog">کاتالوگ نمونه</Link><Link href="/catalog?sort=price-asc">قیمت‌های نمونه</Link></div>
      <div className="footer-links"><strong>مدیریت</strong><Link href="/admin/login">ورود مدیر آزمایشی</Link><a href="/api/docs" target="_blank" rel="noreferrer">مستندات API</a></div>
    </div>
    <div className="shell footer-bottom"><span>این نسخه فاقد موجودی، سفارش، سبد، پرداخت یا ارسال است.</span><span>© طراحی مفهومی · دادهٔ مصنوعی</span></div>
  </footer>;
}
