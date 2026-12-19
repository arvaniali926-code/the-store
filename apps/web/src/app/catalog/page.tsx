import type { Metadata } from 'next';
import Link from 'next/link';
import { ProductCard } from '@/components/product-card';
import { getBrands, getCategories, getProducts, getSpecificationFilters, hasCatalogDataError } from '@/lib/api';
import type { PublicSpecificationFilter } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'فهرست لپ‌تاپ‌ها', description: 'جست‌وجو و فیلتر محصولات منتشرشده بر اساس برند، دسته‌بندی، مشخصات فنی و قیمت.', alternates: { canonical: '/catalog' }, robots: { index: false, follow: true } };

type SearchParams = Record<string, string | string[] | undefined>;
function first(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value : '';
}
function hiddenSpecValues(params: SearchParams): Array<[string, string]> {
  return Object.entries(params).filter(([key, value]) => key.startsWith('spec_') && typeof value === 'string') as Array<[string, string]>;
}

function SpecificationFilter({ definition, selected }: { definition: PublicSpecificationFilter; selected?: string }) {
  if (!definition.options.length) return null;
  return <label className="filter-field"><span>{definition.label}{definition.unitCode ? ` (${definition.unitCode})` : ''}</span><select name={`spec_${definition.key}`} defaultValue={selected ?? ''}>
    <option value="">همهٔ گزینه‌ها</option>
    {definition.options.map((option) => <option key={option} value={option}>{option}{definition.unitCode === 'GB' ? ' گیگابایت' : definition.unitCode === 'IN' ? ' اینچ' : ''}</option>)}
  </select></label>;
}

export default async function CatalogPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const query = first(params.q);
  const selectedCategory = first(params.category);
  const selectedBrand = first(params.brand);
  const minPrice = first(params.minPriceToman);
  const maxPrice = first(params.maxPriceToman);
  const sort = first(params.sort) || 'newest';
  const currentPage = first(params.page) || '1';
  const specs = hiddenSpecValues(params);
  const queryParams = new URLSearchParams();
  for (const [key, value] of Object.entries({ q: query, category: selectedCategory, brand: selectedBrand, minPriceToman: minPrice, maxPriceToman: maxPrice, sort, page: currentPage, pageSize: '12' })) if (value) queryParams.set(key, value);
  for (const [key, value] of specs) queryParams.set(key, value);
  const [result, categories, brands, specFilters] = await Promise.all([
    getProducts(queryParams.toString()),
    getCategories(),
    getBrands(),
    getSpecificationFilters(selectedCategory || undefined),
  ]);
  const hasFilters = Boolean(query || selectedCategory || selectedBrand || minPrice || maxPrice || specs.length);
  return <div className="shell page-shell">
    <header className="page-heading">
      <div><span className="eyebrow">کاتالوگ فنی · همهٔ رکوردها ساختگی</span><h1>{query ? `جست‌وجو برای «${query}»` : 'مدل‌های لپ‌تاپ نمونه'}</h1><p>فقط محصولات منتشرشده نشان داده می‌شوند؛ انتشار دربارهٔ موجودی یا امکان خرید چیزی نمی‌گوید.</p></div>
      <span className="sample-count"><Link href="/assistant">راهنمای محلی انتخاب لپ‌تاپ</Link> · {new Intl.NumberFormat('fa-IR').format(result.pagination.total)} مدل ساختگی</span>
    </header>
    <div className="catalog-layout">
      <aside className="filter-sidebar" aria-label="فیلترهای کاتالوگ">
        <form action="/catalog" method="get" className="filter-form">
          {query ? <input type="hidden" name="q" value={query} /> : null}
          <div className="filter-head"><h2>فیلترها</h2>{hasFilters ? <Link href="/catalog">پاک‌کردن</Link> : null}</div>
          <label className="filter-field"><span>دسته‌بندی</span><select name="category" defaultValue={selectedCategory}><option value="">همهٔ دسته‌ها</option>{categories.map((category) => <option value={category.slug} key={category.slug}>{category.name}</option>)}</select></label>
          <label className="filter-field"><span>برند آزمایشی</span><select name="brand" defaultValue={selectedBrand}><option value="">همهٔ برندها</option>{brands.map((brand) => <option value={brand.slug} key={brand.slug}>{brand.name}</option>)}</select></label>
          {specFilters.items.length ? <fieldset className="filter-fieldset"><legend>مشخصات فنی</legend>{specFilters.items.map((definition) => <SpecificationFilter definition={definition} key={definition.key} selected={first(params[`spec_${definition.key}`])} />)}</fieldset> : null}
          <fieldset className="filter-fieldset"><legend>بازهٔ قیمت · تومان ساختگی</legend><label className="filter-field"><span>از (تومان)</span><input inputMode="numeric" name="minPriceToman" defaultValue={minPrice} placeholder="مثلاً ۵۰۰۰۰۰۰۰" /></label><label className="filter-field"><span>تا (تومان)</span><input inputMode="numeric" name="maxPriceToman" defaultValue={maxPrice} placeholder="مثلاً ۱۰۰۰۰۰۰۰۰" /></label></fieldset>
          <label className="filter-field"><span>مرتب‌سازی</span><select name="sort" defaultValue={sort}><option value="newest">جدیدترین نمونه‌ها</option><option value="price-asc">قیمت: کم به زیاد</option><option value="price-desc">قیمت: زیاد به کم</option><option value="title">نام محصول</option></select></label>
          <button className="button button-primary full-button" type="submit">اعمال فیلترها</button>
          <p className="filter-note">قیمت‌ها از مبلغ صحیح IRR به تومان تبدیل می‌شوند. هیچ محاسبهٔ شناوری انجام نمی‌شود.</p>
        </form>
      </aside>
      <section className="catalog-results" aria-labelledby="catalog-results-title">
        <div className="results-context"><h2 id="catalog-results-title">{result.items.length ? 'نتایج منتشرشدهٔ نمونه' : 'نتیجه‌ای در فهرست نمونه نیست'}</h2><span>{new Intl.NumberFormat('fa-IR').format(result.pagination.total)} نتیجه</span></div>
        {result.items.length ? <div className="product-grid catalog-grid">{result.items.map((product, index) => <ProductCard product={product} index={index} key={product.slug} />)}</div> : hasCatalogDataError(result) ? <div className="empty-state"><span className="empty-icon" aria-hidden="true">!</span><h3>سرویس کاتالوگ در دسترس نیست.</h3><p>{result.dataNotice}</p><Link className="button button-outline" href="/catalog">تلاش دوباره</Link></div> : <div className="empty-state"><span className="empty-icon" aria-hidden="true">⌕</span><h3>مدلی با این فیلترها پیدا نشد.</h3><p>عبارت یا فیلتر را تغییر دهید. دادهٔ این صفحه صرفاً برای آزمون فنی است.</p><Link className="button button-outline" href="/catalog">نمایش همهٔ مدل‌ها</Link></div>}
        {result.pagination.totalPages > 1 ? <nav className="pagination" aria-label="صفحه‌بندی نتایج">{result.pagination.page > 1 ? <Link href={`/catalog?${new URLSearchParams([...queryParams, ['page', String(result.pagination.page - 1)]])}`}>صفحهٔ قبل</Link> : <span aria-disabled="true">صفحهٔ قبل</span>}<span>صفحهٔ {new Intl.NumberFormat('fa-IR').format(result.pagination.page)} از {new Intl.NumberFormat('fa-IR').format(result.pagination.totalPages)}</span>{result.pagination.page < result.pagination.totalPages ? <Link href={`/catalog?${new URLSearchParams([...queryParams, ['page', String(result.pagination.page + 1)]])}`}>صفحهٔ بعد</Link> : <span aria-disabled="true">صفحهٔ بعد</span>}</nav> : null}
      </section>
    </div>
  </div>;
}
