import Link from 'next/link';
import { LaptopArtwork } from '@/components/laptop-artwork';
import { ProductCard } from '@/components/product-card';
import { SectionHeading } from '@/components/section-heading';
import { getCategories, getProducts, hasCatalogDataError } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [catalog, categories] = await Promise.all([
    getProducts('pageSize=4&sort=newest'),
    getCategories(),
  ]);
  return <div className="shell page-shell">
    <section className="hero-grid">
      <div className="hero-copy">
        <span className="eyebrow eyebrow-light"><i className="eyebrow-spark" />کاتالوگ فنی · نسخهٔ نمونه</span>
        <h1>انتخابی مطمئن،<br /><em>از مشخصات شروع می‌شود.</em></h1>
        <p>مدل‌های ساختگی را بر اساس مشخصات ببینید و جست‌وجو کنید. این نسخه به موجودی، سبد خرید یا خرید آنلاین متصل نیست.</p>
        <div className="hero-actions"><Link className="button button-light" href="/catalog">دیدن کاتالوگ نمونه <span aria-hidden="true">←</span></Link><Link className="button button-ghost-light" href="/admin/login">ورود به مدیریت</Link></div>
        <div className="hero-note"><span aria-hidden="true">✳</span><span>محتوا، عکس‌ها و قیمت‌ها <strong>کاملاً ساختگی‌اند.</strong></span></div>
      </div>
      <div className="hero-art">
        <LaptopArtwork title="لپ‌تاپ آزمایشی" variant="hero" tone={0} />
        <span className="hero-float-card hero-float-one"><small>شناسه مدل</small><b><bdi>DEMO · آزمایشی</bdi></b></span>
        <span className="hero-float-card hero-float-two"><small>اطلاعات فنی</small><b>نوع‌دار و قابل فیلتر</b></span>
        <span className="hero-coordinate">CATALOG STUDY / 04</span>
      </div>
    </section>

    <section className="catalog-intro-section">
      <SectionHeading eyebrow="شروع با نیاز" title="به‌جای موجودی، مشخصات را مقایسه کنید." description="این محیط فقط برای بازبینی مدل داده و تجربهٔ کاتالوگ است؛ اطلاعات واقعی یا قابل‌خرید نیستند." />
      <div className="quick-path-grid">
        {categories.slice(0, 4).map((category, index) => <Link className="quick-path" href={`/categories/${encodeURIComponent(category.slug)}`} key={category.id}>
          <span className={`quick-path-icon quick-path-tone-${index}`} aria-hidden="true">{['◌', '▤', '✳', '⌘'][index]}</span><strong>{category.name}</strong><small>{category.productCount} مدل ساختگی</small><span className="quick-path-arrow" aria-hidden="true">←</span>
        </Link>)}
        {!categories.length ? <Link className="quick-path" href="/catalog"><span className="quick-path-icon">⌕</span><strong>همهٔ مدل‌های نمونه</strong><small>کاتالوگ ساختگی</small><span className="quick-path-arrow" aria-hidden="true">←</span></Link> : null}
      </div>
    </section>

    <section className="featured-section">
      <div className="section-heading section-heading-inline"><div><span className="eyebrow">مدل‌های ساختگی</span><h2>چند رکورد برای دیدن کاتالوگ</h2><p>فیلد عمومی از وضعیت انتشار می‌آید؛ اطلاعات خصوصی مدیر در این کارت‌ها نیست.</p></div><Link className="text-link" href="/catalog">همهٔ مدل‌ها <span aria-hidden="true">←</span></Link></div>
      {catalog.items.length ? <div className="product-grid">{catalog.items.map((product, index) => <ProductCard product={product} index={index} key={product.slug} />)}</div> : hasCatalogDataError(catalog) ? <div className="empty-state"><h3>سرویس کاتالوگ در دسترس نیست.</h3><p>{catalog.dataNotice}</p><Link className="button button-outline" href="/catalog">بررسی کاتالوگ</Link></div> : <div className="empty-state"><h3>کاتالوگ نمونه هنوز بارگذاری نشده است.</h3><p>اگر این برنامه را به‌تازگی اجرا کرده‌اید، مطمئن شوید API و پایگاه‌دادهٔ محلی بالا هستند.</p><Link className="button button-outline" href="/catalog">باز کردن کاتالوگ</Link></div>}
    </section>

    <section className="trust-panel">
      <div className="trust-panel-intro"><span className="eyebrow eyebrow-light">مرزهای داده روشن است</span><h2>انتشار محصول،<br />موجودی نیست.</h2><p>در API عمومی فقط محصول منتشرشده و دادهٔ صریح کاتالوگ نمایش داده می‌شود. این پیاده‌سازی هیچ موجودی فروشگاه یا گزارش تأمین‌کننده‌ای ندارد.</p></div>
      <div className="trust-points"><article><span>01</span><strong>خانواده و SKU جدا</strong><p>هر پیکربندی در کاتالوگ variant مستقل دارد.</p></article><article><span>02</span><strong>پول دقیق</strong><p>قیمت صحیح IRR با تبدیل آشکار به تومان.</p></article><article><span>03</span><strong>انتشار کنترل‌شده</strong><p>پیش‌نویس و بازبینی در پاسخ عمومی نیست.</p></article><article><span>04</span><strong>تصویر آزمایشی</strong><p>رسانه با متن جایگزین و مسیر دسترسی جدا.</p></article></div>
    </section>

    <section className="admin-callout"><div><span className="eyebrow">ابزار داخلی · دادهٔ ساختگی</span><h2>چرخهٔ کاتالوگ را در پنل آزمایشی مرور کنید.</h2><p>ایجاد پیش‌نویس، ثبت قیمت دقیق، تصویر محلی، بازبینی و انتشار نقش‌محور.</p></div><Link className="button button-primary" href="/admin/login">ورود مدیر آزمایشی <span aria-hidden="true">←</span></Link></section>
  </div>;
}
