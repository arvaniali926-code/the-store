import Link from 'next/link';
import { ProductCard } from '@/components/product-card';
import { SectionHeading } from '@/components/section-heading';
import { getBrands, getCategories, getProducts, hasCatalogDataError } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [catalog, categories, brands] = await Promise.all([
    getProducts('pageSize=4&sort=newest'), getCategories(), getBrands(),
  ]);
  const failed = hasCatalogDataError(catalog);
  return <div className="shell page-shell storefront-home">
    <section className="hero-grid">
      <div className="hero-copy"><span className="eyebrow eyebrow-light"><i className="eyebrow-spark" />فروشگاه تخصصی لپ‌تاپ</span>
        <h1>انتخاب دقیق‌تر،<br /><em>با مقایسهٔ واقعی.</em></h1>
        <p>مدل‌ها را بر اساس مشخصات منتشرشده بررسی کنید، تفاوت پیکربندی‌ها را ببینید و انتخاب‌های خود را برای مقایسه نگه دارید.</p>
        <div className="hero-actions"><Link className="button button-light" href="/catalog">مشاهدهٔ لپ‌تاپ‌ها <span aria-hidden="true">←</span></Link><Link className="button button-ghost-light" href="/catalog?sort=price-asc">بر اساس بودجه</Link></div>
        <div className="hero-note"><span aria-hidden="true">✳</span><span>قیمت و وضعیت فقط از اطلاعات عمومی منتشرشدهٔ کاتالوگ</span></div>
      </div><div className="hero-art" aria-hidden="true"><div className="hero-product-mark"><span>SPEC</span><b>01</b><i /></div><span className="hero-coordinate">LAPTOPS / FIND YOUR FIT</span></div>
    </section>

    <section className="catalog-intro-section"><SectionHeading eyebrow="کاوش بر اساس دسته‌بندی" title="از کاربرد خودتان شروع کنید" description="دسته‌ها از محصولاتی می‌آیند که اکنون در کاتالوگ عمومی منتشر شده‌اند." />
      <div className="quick-path-grid">{categories.slice(0, 4).map((category, index) => <Link className="quick-path" href={`/categories/${encodeURIComponent(category.slug)}`} key={category.id}><span className={`quick-path-icon quick-path-tone-${index}`} aria-hidden="true">{['◌', '▤', '✳', '⌘'][index]}</span><strong>{category.name}</strong><small>{category.productCount} محصول</small><span className="quick-path-arrow" aria-hidden="true">←</span></Link>)}
        {!categories.length && !failed ? <p className="empty-state">دسته‌بندی منتشرشده‌ای وجود ندارد.</p> : null}</div>
    </section>

    <section className="featured-section"><div className="section-heading section-heading-inline"><div><span className="eyebrow">به‌تازگی به‌روز شده‌اند</span><h2>محصولات منتخب</h2><p>بر پایهٔ ترتیب به‌روزرسانی کاتالوگ؛ بدون ادعای پرفروش‌بودن.</p></div><Link className="text-link" href="/catalog">مشاهدهٔ همه <span aria-hidden="true">←</span></Link></div>
      {catalog.items.length ? <div className="product-grid">{catalog.items.map((product, index) => <ProductCard product={product} index={index} key={product.slug} />)}</div> : <div className="empty-state"><h3>{failed ? 'سرویس کاتالوگ در دسترس نیست.' : 'محصول منتشرشده‌ای موجود نیست.'}</h3><p>{failed ? 'لطفاً بعداً دوباره تلاش کنید.' : 'با انتشار محصولات، آن‌ها در این بخش نمایش داده می‌شوند.'}</p><Link className="button button-outline" href="/catalog">رفتن به کاتالوگ</Link></div>}
    </section>

    <section className="home-brand-section"><SectionHeading eyebrow="برندهای کاتالوگ" title="برندهای موجود" description="فقط برندهای دارای محصول منتشرشده نمایش داده می‌شوند."/><div className="brand-list">{brands.map((brand) => <Link href={`/brands/${encodeURIComponent(brand.slug)}`} key={brand.slug}><strong>{brand.name}</strong><span>{brand.productCount} محصول</span></Link>)}{!brands.length ? <p className="admin-muted">هنوز برندی با محصول منتشرشده موجود نیست.</p> : null}</div></section>

    <section className="trust-panel"><div className="trust-panel-intro"><span className="eyebrow eyebrow-light">راهنمای انتخاب</span><h2>مشخصات را<br />کنار هم ببینید.</h2><p>برای مقایسهٔ درست، پیکربندی دقیق و اطلاعات ثبت‌نشده را هم در نظر بگیرید.</p><Link className="button button-light" href="/catalog">شروع بررسی</Link></div><div className="trust-points"><article><span>01</span><strong>جست‌وجو و فیلتر</strong><p>یافتن مدل‌ها با مشخصات واقعی ثبت‌شده.</p></article><article><span>02</span><strong>مقایسهٔ فنی</strong><p>دیدن تفاوت مشخصات و موارد ثبت‌نشده.</p></article><article><span>03</span><strong>ذخیرهٔ انتخاب</strong><p>علاقه‌مندی و مقایسه روی همین مرورگر.</p></article><article><span>04</span><strong>شفافیت وضعیت</strong><p>موجودی نامطمئن یا کهنه قطعی نمایش داده نمی‌شود.</p></article></div></section>
  </div>;
}
