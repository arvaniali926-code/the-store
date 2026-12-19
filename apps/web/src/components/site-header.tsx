import Link from 'next/link';
import { GuestHeaderActions } from '@/components/guest-actions';
import { getCategories } from '@/lib/api';
import { STORE_NAME, STORE_TAGLINE } from '@/lib/store-config';

export async function SiteHeader({ query = '' }: { query?: string }) {
  const categories = await getCategories();
  return <header className="site-header">
    <div className="header-main shell">
      <Link className="brand-button" href="/" aria-label={`${STORE_NAME}، خانه` }>
        <span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="M8 13V8h9M32 13V8h-9M8 27v5h9M32 27v5h-9" /><path d="M15 20h10M20 15v10" /><circle cx="20" cy="20" r="2.3" /></svg></span>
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
        <Link href="/">خانه</Link>
        <Link href="/catalog">همهٔ لپ‌تاپ‌ها</Link>
        {categories.slice(0, 5).map((category) => <Link key={category.slug} href={`/categories/${encodeURIComponent(category.slug)}`}>{category.name}</Link>)}
        <Link href="/compare">مقایسه</Link>
        <Link href="/wishlist">علاقه‌مندی‌ها</Link>
        <Link href="/cart">سبد خرید</Link>
        <Link href="/account">حساب کاربری</Link>
      </div>
      <span className="nav-note"><i aria-hidden="true" />مقایسهٔ مشخصات · وضعیت شفاف</span>
    </nav>
  </header>;
}
