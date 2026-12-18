import Link from 'next/link';
import { ProductCard } from '@/components/product-card';
import { getBrands, getProducts } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function BrandPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [brands, result] = await Promise.all([getBrands(), getProducts(`brand=${encodeURIComponent(slug)}&pageSize=60`)]);
  const brand = brands.find((item) => item.slug === slug);
  if (!brand) return <div className="shell page-shell"><div className="empty-state"><h1>برند نمونه پیدا نشد.</h1><Link href="/catalog">بازگشت به کاتالوگ</Link></div></div>;
  return <div className="shell page-shell"><header className="page-heading"><div><span className="eyebrow">برند ساختگی</span><h1>{brand.name}</h1><p>{brand.description ?? 'نام تجاری ساختگی برای نمایش مسیر کاتالوگ.'}</p></div><span className="sample-count">{brand.productCount} مدل نمونه</span></header>{result.items.length ? <div className="product-grid catalog-grid">{result.items.map((item, index) => <ProductCard product={item} index={index} key={item.slug} />)}</div> : <div className="empty-state"><h2>محصولی برای این برند نیست.</h2><Link className="button button-outline" href="/catalog">دیدن همهٔ مدل‌ها</Link></div>}</div>;
}
