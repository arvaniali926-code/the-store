import Link from 'next/link';
import { ProductCard } from '@/components/product-card';
import { getCategories, getProducts } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [categories, result] = await Promise.all([getCategories(), getProducts(`category=${encodeURIComponent(slug)}&pageSize=60`)]);
  const category = categories.find((item) => item.slug === slug);
  if (!category) return <div className="shell page-shell"><div className="empty-state"><h1>دستهٔ نمونه پیدا نشد.</h1><Link href="/catalog">بازگشت به کاتالوگ</Link></div></div>;
  return <div className="shell page-shell"><header className="page-heading"><div><span className="eyebrow">دسته‌بندی ساختگی</span><h1>{category.name}</h1><p>{category.description ?? 'Taxonomy نمونه؛ دسته‌بندی واقعی تأیید نشده است.'}</p></div><span className="sample-count">{category.productCount} مدل نمونه</span></header>{result.items.length ? <div className="product-grid catalog-grid">{result.items.map((item, index) => <ProductCard product={item} index={index} key={item.slug} />)}</div> : <div className="empty-state"><h2>مدلی در این دسته نیست.</h2><Link className="button button-outline" href="/catalog">دیدن همهٔ مدل‌ها</Link></div>}</div>;
}
