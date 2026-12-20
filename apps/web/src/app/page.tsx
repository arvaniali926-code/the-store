import Link from 'next/link';
import { LaptopArtwork } from '@/components/laptop-artwork';
import { ProductCard } from '@/components/product-card';
import { getBrands, getCategories, getProducts, hasCatalogDataError } from '@/lib/api';
import { formatToman } from '@/lib/format';

export const dynamic = 'force-dynamic';

const guideLinks = [
  { number: '01', title: 'برای چه کاری؟', text: 'کار، دانشگاه، طراحی یا بازی را به مشخصات قابل بررسی تبدیل کنید.', href: '/assistant', action: 'راهنمای انتخاب' },
  { number: '02', title: 'چه چیزی مهم است؟', text: 'پردازنده، حافظه، گرافیک و نمایشگر را کنار هم ببینید.', href: '/catalog', action: 'کاوش مشخصات' },
  { number: '03', title: 'کدام تفاوت دارد؟', text: 'دو تا چهار مدل را در یک جدول قابل‌خواندن مقایسه کنید.', href: '/compare', action: 'مقایسهٔ مدل‌ها' },
];

function Arrow() { return <svg aria-hidden="true" viewBox="0 0 20 20"><path d="M4 10h11M10 5l5 5-5 5" /></svg>; }

export default async function HomePage() {
  const [catalog, categories, brands] = await Promise.all([
    getProducts('pageSize=8&sort=newest'), getCategories(), getBrands(),
  ]);
  const failed = hasCatalogDataError(catalog);
  const heroProduct = catalog.items[0];
  const featured = catalog.items.slice(0, 4);
  const comparisonPair = catalog.items.slice(0, 2);
  return <div className="shell page-shell storefront-home">
    <section className="atelier-hero" aria-labelledby="hero-title">
      <div className="atelier-copy">
        <div className="atelier-kicker"><span className="atelier-kicker-line" /> کاتالوگ فناوری · نسخهٔ نمایشی</div>
        <h1 id="hero-title">برای انتخابی که<br /><em>به شما می‌آید.</em></h1>
        <p>لپ‌تاپ‌ها را با اطلاعات روشن، مقایسهٔ واقعی مشخصات و بدون حدس‌زدن بررسی کنید.</p>
        <div className="atelier-hero-actions">
          <Link className="button button-gold" href="/catalog">کاوش مجموعه <Arrow /></Link>
          <Link className="atelier-quiet-link" href="/assistant">از نیازتان شروع کنید <span aria-hidden="true">←</span></Link>
        </div>
        <div className="atelier-proof"><span className="atelier-proof-mark" aria-hidden="true">✳</span><span>قیمت از کاتالوگ · موجودی نامطمئن، نامطمئن می‌ماند</span></div>
      </div>
      <div className="atelier-stage" aria-label={heroProduct ? `تصویرسازی ساختگی ${heroProduct.title}` : 'تصویرسازی لپ‌تاپ'}>
        <div className="atelier-orbit atelier-orbit-one" aria-hidden="true" /><div className="atelier-orbit atelier-orbit-two" aria-hidden="true" />
        {heroProduct ? <Link className="atelier-product-art" href={`/products/${encodeURIComponent(heroProduct.slug)}`} aria-label={`دیدن ${heroProduct.title}`}><LaptopArtwork media={heroProduct.media.find((m) => m.isPrimary) ?? heroProduct.media[0]} title={heroProduct.title} variant="hero" /><span className="atelier-art-label"><small>مدل منتخب کاتالوگ</small><strong>{heroProduct.modelName}</strong></span><span className="atelier-price-tag"><small>قیمت ساختگی</small><bdi>{formatToman(heroProduct.priceRange?.min ?? heroProduct.variants[0]?.price)}</bdi></span></Link> : <div className="atelier-empty-art" aria-hidden="true">FORM<br /><i>01</i></div>}
        <span className="atelier-stage-caption">OBJECT STUDY <i>—</i> 0{heroProduct ? 1 : 0}</span>
      </div>
      <span className="atelier-index" aria-hidden="true">A / 01</span>
    </section>

    <section className="atelier-value-strip" aria-label="ویژگی‌های کاتالوگ">
      <div><span>01</span><strong>اطلاعات منبع‌دار</strong><small>مشخصات از رکورد محصول</small></div>
      <div><span>02</span><strong>مقایسهٔ شفاف</strong><small>جای خالی، پنهان نمی‌شود</small></div>
      <div><span>03</span><strong>وضعیت صادقانه</strong><small>نامعلوم، وعدهٔ خرید نیست</small></div>
    </section>

    <section className="atelier-categories" aria-labelledby="category-heading">
      <div className="atelier-section-heading"><div><span className="atelier-overline">مجموعه‌ها / ۰{categories.length}</span><h2 id="category-heading">کاوش بر اساس کاربرد</h2><p>از مسیر خودتان وارد مجموعه شوید.</p></div><Link className="atelier-underline-link" href="/catalog">همهٔ محصولات <Arrow /></Link></div>
      <div className="atelier-category-grid">{categories.slice(0, 4).map((category, index) => <Link className={`atelier-category atelier-category-${index + 1}`} href={`/categories/${encodeURIComponent(category.slug)}`} key={category.id}><span className="atelier-category-index">0{index + 1} / COLLECTION</span><strong>{category.name}</strong><span className="atelier-category-count">{category.productCount} مدل در کاتالوگ <Arrow /></span><span className="atelier-category-glyph" aria-hidden="true">{['◒', '⌘', '◈', '⌁'][index]}</span></Link>)}{!categories.length && !failed ? <p className="empty-state">هنوز مجموعهٔ منتشرشده‌ای وجود ندارد.</p> : null}</div>
    </section>

    <section className="atelier-products" aria-labelledby="products-heading">
      <div className="atelier-section-heading"><div><span className="atelier-overline">تازه در کاتالوگ</span><h2 id="products-heading">مدل‌هایی برای بررسی</h2><p>مرتب‌شده بر اساس آخرین به‌روزرسانی؛ نه ادعای محبوبیت یا فروش.</p></div><Link className="atelier-underline-link" href="/catalog">مشاهدهٔ مجموعه <Arrow /></Link></div>
      {featured.length ? <div className="product-grid atelier-product-grid">{featured.map((product, index) => <ProductCard product={product} index={index} key={product.slug} />)}</div> : <div className="atelier-empty-state"><span className="atelier-overline">{failed ? 'اتصال کاتالوگ' : 'هنوز خالی'}</span><h3>{failed ? 'کاتالوگ موقتاً در دسترس نیست.' : 'مدلی برای نمایش منتشر نشده است.'}</h3><p>{failed ? 'کمی بعد دوباره تلاش کنید.' : 'با انتشار دادهٔ محصول، این مجموعه به‌روز می‌شود.'}</p><Link className="button button-outline" href="/catalog">رفتن به کاتالوگ</Link></div>}
    </section>

    <section className="atelier-compare-feature" aria-labelledby="compare-feature-title">
      <div className="atelier-compare-copy"><span className="atelier-overline">مقایسه / انتخاب دقیق‌تر</span><h2 id="compare-feature-title">تفاوت‌ها را<br /><em>با چشم خودتان ببینید.</em></h2><p>دو تا چهار محصول را انتخاب کنید؛ مشخصات ثبت‌شده و موارد ناموجود را کنار هم ببینید.</p><Link className="button button-dark" href={comparisonPair.length > 1 ? `/compare?products=${comparisonPair.map((p) => encodeURIComponent(p.slug)).join(',')}` : '/catalog'}>شروع مقایسه <Arrow /></Link><small>بدون امتیازدهی ساختگی یا نتیجهٔ خرید خودکار</small></div>
      <div className="atelier-compare-visual">{comparisonPair.map((product, index) => <Link className={`atelier-compare-object atelier-compare-object-${index + 1}`} href={`/products/${encodeURIComponent(product.slug)}`} key={product.slug}><LaptopArtwork media={product.media.find((m) => m.isPrimary) ?? product.media[0]} title={product.title} variant="small" tone={index} /><span>0{index + 1} <bdi>{product.modelName}</bdi></span></Link>)}{comparisonPair.length < 2 ? <p>برای پیش‌نمایش مقایسه، دو محصول منتشرشده لازم است.</p> : null}<span className="atelier-vs" aria-hidden="true">VS</span></div>
    </section>

    <section className="atelier-guide" aria-labelledby="guide-heading"><div className="atelier-section-heading"><div><span className="atelier-overline">راهنمای انتخاب</span><h2 id="guide-heading">از نیاز تا مشخصات</h2></div><Link className="atelier-underline-link" href="/assistant">همراه محلی انتخاب <Arrow /></Link></div><div className="atelier-guide-grid">{guideLinks.map((item) => <article key={item.number}><span className="atelier-guide-number">{item.number}</span><h3>{item.title}</h3><p>{item.text}</p><Link href={item.href}>{item.action} <span aria-hidden="true">←</span></Link></article>)}</div><p className="atelier-honesty-note">راهنمای انتخاب این محیط محلی و قاعده‌محور است؛ مدل هوش مصنوعی یا پردازش بیرونی استفاده نمی‌شود.</p></section>

    <section className="atelier-brands" aria-labelledby="brands-heading"><div className="atelier-section-heading"><div><span className="atelier-overline">نام‌های کاتالوگ</span><h2 id="brands-heading">برندها، در یک نگاه</h2></div></div><div className="atelier-brand-list">{brands.map((brand, index) => <Link href={`/brands/${encodeURIComponent(brand.slug)}`} key={brand.slug}><span>0{index + 1}</span><strong>{brand.name}</strong><small>{brand.productCount} مدل</small></Link>)}{!brands.length ? <p>برندی با محصول منتشرشده موجود نیست.</p> : null}</div></section>

    <section className="atelier-last-word"><div><span className="atelier-overline">شکلِ خوب، انتخابِ روشن</span><h2>یک انتخاب خوب<br />با سؤال درست شروع می‌شود.</h2><p>مقایسه کنید، فهرست علاقه‌مندی بسازید و اطلاعات را در صفحهٔ هر محصول دوباره بررسی کنید.</p></div><div className="atelier-last-actions"><Link className="button button-gold" href="/catalog">دیدن مدل‌ها <Arrow /></Link><Link className="atelier-last-link" href="/account/login">ورود یا ساخت حساب <span aria-hidden="true">←</span></Link></div><span className="atelier-last-ornament" aria-hidden="true">A</span></section>
  </div>;
}
