import Link from 'next/link';

export function SiteHeader({ query = '' }: { query?: string }) {
  return <header className="site-header">
    <div className="header-main shell">
      <Link className="brand-button" href="/" aria-label="فروشگاه لپ‌تاپ نمونه، خانه">
        <span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="M8 13V8h9M32 13V8h-9M8 27v5h9M32 27v5h-9" /><path d="M15 20h10M20 15v10" /><circle cx="20" cy="20" r="2.3" /></svg></span>
        <span className="brand-copy"><strong>فروشگاه لپ‌تاپ</strong><small>هویت بصریِ بدون نام</small></span>
      </Link>
      <form className="header-search" action="/catalog" method="get" role="search">
        <label className="sr-only" htmlFor="global-search">جست‌وجوی مدل، برند یا کاربرد</label>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.7" /><path d="m16 16 4.2 4.2" /></svg>
        <input id="global-search" type="search" name="q" defaultValue={query} placeholder="مدل، برند یا کاربرد را جست‌وجو کنید" autoComplete="off" />
        <button type="submit" aria-label="جست‌وجو">جست‌وجو</button>
      </form>
      <Link className="admin-entry" href="/admin/login"><span aria-hidden="true">◈</span> پنل مدیریت</Link>
    </div>
    <nav className="main-nav shell" aria-label="ناوبری اصلی">
      <div className="nav-links">
        <Link href="/">خانه</Link>
        <Link href="/catalog">کاتالوگ نمونه</Link>
        <Link href="/catalog?sort=price-asc">مرتب‌سازی قیمت</Link>
        <Link href="/admin/login">مدیریت کاتالوگ</Link>
      </div>
      <span className="nav-note"><i aria-hidden="true" />محصولات و اعداد ساختگی‌اند</span>
    </nav>
  </header>;
}
