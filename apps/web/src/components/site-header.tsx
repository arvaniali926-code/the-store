import Link from 'next/link';
import { GuestHeaderActions } from '@/components/guest-actions';
import { getCategories } from '@/lib/api';
import { STORE_NAME, STORE_TAGLINE } from '@/lib/store-config';

export async function SiteHeader({ query = '' }: { query?: string }) {
  const categories = await getCategories();
  return <header className="site-header">
    <div className="header-main shell">
      <Link className="brand-button" href="/" aria-label={`${STORE_NAME}، خانه`}>
        <span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="M9 30V10h5l6 8 6-8h5v20M14 30V19m12 11V19" /><path d="M5 35h30" /></svg></span>
        <span className="brand-copy"><strong>{STORE_NAME}</strong><small>{STORE_TAGLINE}</small></span>
      </Link>
      <form className="header-search" action="/catalog" method="get" role="search">
        <label className="sr-only" htmlFor="global-search">جست‌وجوی مدل، برند یا کاربرد</label>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.7" /><path d="m16 16 4.2 4.2" /></svg>
        <input id="global-search" type="search" name="q" defaultValue={query} placeholder="مدل، برند یا کاربرد را جست‌وجو کنید" autoComplete="off" />
        <button type="submit" aria-label="جست‌وجو">جست‌وجو</button>
      </form>
      <div className="header-quick-actions"><GuestHeaderActions /></div>
    </div>
    <nav className="main-nav shell" aria-label="ناوبری اصلی">
      <div className="nav-links">
        <Link href="/catalog">مجموعهٔ لپ‌تاپ‌ها</Link>
        {categories.slice(0, 3).map((category) => <Link key={category.slug} href={`/categories/${encodeURIComponent(category.slug)}`}>{category.name}</Link>)}
        <Link href="/compare">مقایسه</Link>
        <Link href="/assistant">راهنمای انتخاب</Link>
      </div>
      <Link className="nav-account-link" href="/account/login">حساب کاربری <span aria-hidden="true">↗</span></Link>
    </nav>
    <details className="mobile-menu shell">
      <summary><span className="mobile-menu-icon" aria-hidden="true"><i /><i /><i /></span><span>منو و مجموعه‌ها</span><span className="mobile-menu-chevron" aria-hidden="true">⌄</span></summary>
      <nav aria-label="ناوبری موبایل">
        <Link href="/">خانه</Link><Link href="/catalog">همهٔ لپ‌تاپ‌ها</Link>
        {categories.slice(0, 4).map((category) => <Link key={category.slug} href={`/categories/${encodeURIComponent(category.slug)}`}>{category.name}</Link>)}
        <Link href="/compare">مقایسهٔ لپ‌تاپ‌ها</Link><Link href="/assistant">راهنمای محلی انتخاب</Link><Link href="/wishlist">علاقه‌مندی‌ها</Link><Link href="/cart">سبد خرید</Link><Link href="/account/login">ورود مشتری</Link><Link href="/admin/login">ورود مدیر</Link>
      </nav>
    </details>
  </header>;
}
