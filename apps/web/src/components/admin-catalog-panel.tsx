'use client';

import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';

interface AdminUser {
  id: string;
  email: string;
  role: string;
  isDemo: boolean;
  permissions: string[];
}
interface AdminBrand { id: string; name: string; isActive: boolean }
interface AdminCategory { id: string; name: string; isActive: boolean }
interface AdminDefinition { id: string; key: string; label: string; valueType: string; unitCode: string | null; isActive: boolean; enumOptions: unknown }
interface AdminVariant {
  id: string;
  sku: string;
  label: string;
  isActive: boolean;
  isDefault: boolean;
  price: { display: { amount: string; unit: string; exact: boolean } } | null;
  media: Array<{ id: string; url: string; altText: string; isPrimary: boolean }>;
}
interface AdminProduct {
  id: string;
  slug: string;
  title: string;
  modelName: string;
  shortDescription: string;
  status: 'DRAFT' | 'IN_REVIEW' | 'PUBLISHED' | 'ARCHIVED';
  brand: { id: string; name: string; isActive: boolean };
  category: { id: string; name: string; isActive: boolean };
  variants: AdminVariant[];
  media: Array<{ id: string; url: string; altText: string; isPrimary: boolean }>;
}
interface ResponseError { error?: { message?: string | string[] } }
interface AdminData {
  user?: AdminUser;
  items?: AdminProduct[];
  brands?: AdminBrand[];
  categories?: AdminCategory[];
  definitions?: AdminDefinition[];
  error?: { message?: string | string[] };
}

function apiError(payload: ResponseError | null): string {
  const message = payload?.error?.message;
  if (Array.isArray(message)) return message.join(' ');
  return message || 'درخواست انجام نشد.';
}
function csrfToken(): string {
  const prefix = 'store_admin_csrf=';
  const cookie = document.cookie.split('; ').find((item) => item.startsWith(prefix));
  return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : '';
}
function statusName(status: AdminProduct['status']): string {
  return ({ DRAFT: 'پیش‌نویس', IN_REVIEW: 'در انتظار بازبینی', PUBLISHED: 'منتشرشده', ARCHIVED: 'بایگانی‌شده' })[status];
}
function optionsFor(definition: AdminDefinition): string[] {
  return Array.isArray(definition.enumOptions) ? definition.enumOptions.filter((value): value is string => typeof value === 'string') : [];
}

async function parseResponse(response: Response): Promise<AdminData> {
  try { return await response.json() as AdminData; } catch { return {}; }
}

export function AdminCatalogPanel() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [brands, setBrands] = useState<AdminBrand[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [definitions, setDefinitions] = useState<AdminDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyKey, setBusyKey] = useState('');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftModel, setDraftModel] = useState('');
  const [draftShort, setDraftShort] = useState('');
  const [draftDescription, setDraftDescription] = useState('');
  const [draftBrand, setDraftBrand] = useState('');
  const [draftCategory, setDraftCategory] = useState('');
  const [draftSku, setDraftSku] = useState('DEMO-NEW-001');
  const [draftPrice, setDraftPrice] = useState('68900000');
  const [specValues, setSpecValues] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const meResponse = await fetch('/api/v1/admin/auth/me', { credentials: 'same-origin', cache: 'no-store' });
      const mePayload = await parseResponse(meResponse);
      if (!meResponse.ok || !mePayload.user) {
        setUser(null);
        setLoading(false);
        return;
      }
      setUser(mePayload.user);
      const [productResponse, brandResponse, categoryResponse, definitionResponse] = await Promise.all([
        fetch('/api/v1/admin/catalog/products?pageSize=100', { credentials: 'same-origin', cache: 'no-store' }),
        fetch('/api/v1/admin/catalog/brands', { credentials: 'same-origin', cache: 'no-store' }),
        fetch('/api/v1/admin/catalog/categories', { credentials: 'same-origin', cache: 'no-store' }),
        fetch('/api/v1/admin/catalog/specifications', { credentials: 'same-origin', cache: 'no-store' }),
      ]);
      const [productData, brandData, categoryData, definitionData] = await Promise.all([productResponse.json(), brandResponse.json(), categoryResponse.json(), definitionResponse.json()]);
      if (!productResponse.ok) throw new Error(apiError(productData));
      if (!brandResponse.ok) throw new Error(apiError(brandData));
      if (!categoryResponse.ok) throw new Error(apiError(categoryData));
      if (!definitionResponse.ok) throw new Error(apiError(definitionData));
      setProducts(productData.items ?? []);
      setBrands(brandData.items ?? []);
      setCategories(categoryData.items ?? []);
      setDefinitions((definitionData.items ?? []).filter((item: AdminDefinition) => item.isActive));
      setDraftBrand((current) => current || brandData.items?.[0]?.id || '');
      setDraftCategory((current) => current || categoryData.items?.find((item: AdminCategory) => item.isActive)?.id || '');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'دریافت اطلاعات مدیر ناموفق بود.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    setSpecValues((current) => {
      const next = { ...current };
      for (const definition of definitions) {
        if (next[definition.key] !== undefined) continue;
        next[definition.key] = optionsFor(definition)[0] ?? (definition.valueType === 'BOOLEAN' ? 'true' : definition.valueType === 'TEXT' ? 'پردازندهٔ نمونه' : '16');
      }
      return next;
    });
  }, [definitions]);

  const canCreate = useMemo(() => Boolean(user?.permissions.includes('catalog:write')), [user]);
  const canPrice = useMemo(() => Boolean(user?.permissions.includes('catalog:price')), [user]);
  const canSubmit = useMemo(() => Boolean(user?.permissions.includes('catalog:submit')), [user]);
  const canPublish = useMemo(() => Boolean(user?.permissions.includes('catalog:publish')), [user]);
  const canArchive = useMemo(() => Boolean(user?.permissions.includes('catalog:archive')), [user]);

  async function request(path: string, method: string, body?: unknown, formData?: FormData) {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (method !== 'GET') headers['x-csrf-token'] = csrfToken();
    if (body !== undefined) headers['content-type'] = 'application/json';
    const response = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers,
      body: formData ?? (body === undefined ? undefined : JSON.stringify(body)),
    });
    const payload = response.status === 204 ? {} : await parseResponse(response);
    if (!response.ok) throw new Error(apiError(payload));
    return payload;
  }

  async function perform(key: string, callback: () => Promise<unknown>, success: string) {
    setBusyKey(key);
    setError('');
    setNotice('');
    try {
      await callback();
      setNotice(success);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'درخواست انجام نشد.');
    } finally {
      setBusyKey('');
    }
  }

  async function createProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draftBrand || !draftCategory) { setError('برای ایجاد محصول، برند و دسته‌بندی فعال لازم است.'); return; }
    const specifications = definitions.filter((definition) => definition.isActive).map((definition) => {
      const raw = specValues[definition.key] ?? '';
      return { key: definition.key, value: definition.valueType === 'BOOLEAN' ? raw === 'true' : raw, source: 'synthetic-demo-form' };
    });
    const payload = {
      brandId: draftBrand,
      categoryId: draftCategory,
      title: draftTitle,
      modelName: draftModel,
      shortDescription: draftShort,
      description: draftDescription,
      variants: [{ sku: draftSku, label: 'پیکربندی نمونه', isDefault: true, ...(canPrice ? { priceToman: draftPrice } : {}), specifications }],
    };
    await perform('create', () => request('/api/v1/admin/catalog/products', 'POST', payload), 'پیش‌نویس ساخته شد. برای انتشار، تصویر ساختگی مجاز و سپس بازبینی لازم است.');
    setDraftTitle(''); setDraftModel(''); setDraftShort(''); setDraftDescription('');
  }

  async function logout() {
    await perform('logout', () => request('/api/v1/admin/auth/logout', 'POST'), 'از حساب مدیر نمونه خارج شدید.');
    window.location.assign('/admin/login');
  }

  if (loading) return <div className="shell page-shell"><div className="loading-panel" role="status">در حال بارگذاری پنل نمونه…</div></div>;
  if (!user) return <div className="shell page-shell"><div className="empty-state"><span className="eyebrow">نشست مدیر لازم است</span><h1>برای مدیریت وارد شوید.</h1><p>API پیش‌نویس‌ها و عملیات را در سرور محافظت می‌کند؛ این پنل به‌تنهایی دسترسی ایجاد نمی‌کند.</p><Link className="button button-primary" href="/admin/login">ورود مدیر آزمایشی</Link><Link className="text-link" href="/">بازگشت به کاتالوگ عمومی</Link></div></div>;

  return <div className="shell page-shell admin-page">
    <div className="admin-topline"><div><span className="eyebrow">پنل مدیر · کاتالوگ</span><h1>مدیریت محصولات</h1><p>این محیط محلی از داده و حساب ساختگی استفاده می‌کند.</p></div><div className="admin-user-box"><span className="admin-user-dot" /><span><b>{user.email}</b><small>{user.role}{user.isDemo ? ' · حساب نمونه' : ''}</small></span><button className="button button-outline button-small" onClick={logout} disabled={busyKey === 'logout'}>خروج</button></div></div>
    <nav className="admin-domain-nav" aria-label="بخش‌های مدیریت"><Link href="/admin">نمای کلی</Link><Link href="/admin/operations/orders">سفارش‌ها</Link><Link href="/admin/operations/customers">مشتریان</Link><Link href="/admin/catalog" aria-current="page">کاتالوگ</Link><Link href="/admin/suppliers">تأمین‌کنندگان</Link><Link href="/admin/inventory">موجودی</Link><Link href="/admin/commerce">پرداخت و ارسال</Link></nav>
    <div className="admin-banner"><strong>مرز داده</strong><p>قیمت ثبت‌شده، موجودی نیست. هیچ سفارش، سبد، هزینهٔ خرید یا دادهٔ تأمین‌کننده در این پنل وجود ندارد.</p></div>
    {notice ? <p className="form-success" role="status">{notice}</p> : null}
    {error ? <p className="form-error" role="alert">{error}</p> : null}

    {canCreate ? <details className="admin-section-card create-product-section"><summary><span><strong>ساخت پیش‌نویس محصول</strong><small>خانواده + variant مستقل · قیمت صحیح تومان ← IRR</small></span><span className="summary-add" aria-hidden="true">+</span></summary>
      <form className="admin-product-form" onSubmit={createProduct}>
        <div className="form-grid">
          <label className="field"><span>نام نمایشی *</span><input required minLength={4} maxLength={180} value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} placeholder="نام محصول ساختگی" /></label>
          <label className="field"><span>نام مدل *</span><input required minLength={2} maxLength={180} value={draftModel} onChange={(event) => setDraftModel(event.target.value)} placeholder="مدل آزمایشی" /></label>
          <label className="field"><span>توضیح کوتاه *</span><input required minLength={8} maxLength={360} value={draftShort} onChange={(event) => setDraftShort(event.target.value)} placeholder="توضیح آزمایشی کاتالوگ" /></label>
          <label className="field"><span>برند نمونه *</span><select required value={draftBrand} onChange={(event) => setDraftBrand(event.target.value)}><option value="">انتخاب برند</option>{brands.filter((brand) => brand.isActive).map((brand) => <option value={brand.id} key={brand.id}>{brand.name}</option>)}</select></label>
          <label className="field"><span>دسته‌بندی نمونه *</span><select required value={draftCategory} onChange={(event) => setDraftCategory(event.target.value)}><option value="">انتخاب دسته</option>{categories.filter((category) => category.isActive).map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
          <label className="field"><span>SKU ساختگی *</span><input required pattern="[A-Za-z0-9][A-Za-z0-9._-]{2,99}" value={draftSku} onChange={(event) => setDraftSku(event.target.value)} /></label>
          {canPrice ? <label className="field"><span>قیمت نمونه · تومان *</span><input required inputMode="numeric" pattern="[0-9۰-۹٠-٩]{1,15}" value={draftPrice} onChange={(event) => setDraftPrice(event.target.value)} /></label> : <p className="form-help full-field">ثبت قیمت اولیه فقط برای نقش مدیر قیمت فعال است.</p>}
        </div>
        <label className="field full-field"><span>توضیحات *</span><textarea required minLength={10} maxLength={12000} rows={3} value={draftDescription} onChange={(event) => setDraftDescription(event.target.value)} placeholder="صریحاً بنویسید که اطلاعات ساختگی‌اند." /></label>
        {definitions.length ? <fieldset className="admin-spec-fieldset"><legend>مشخصات variant</legend><div className="form-grid">{definitions.map((definition) => <label className="field" key={definition.key}><span>{definition.label}{definition.unitCode ? ` (${definition.unitCode})` : ''}</span>{optionsFor(definition).length ? <select required value={specValues[definition.key] ?? ''} onChange={(event) => setSpecValues((current) => ({ ...current, [definition.key]: event.target.value }))}>{optionsFor(definition).map((option) => <option value={option} key={option}>{option}</option>)}</select> : <input required value={specValues[definition.key] ?? ''} onChange={(event) => setSpecValues((current) => ({ ...current, [definition.key]: event.target.value }))} />}</label>)}</div></fieldset> : null}
        <p className="form-help">محصول ابتدا پیش‌نویس می‌شود. برای انتشار، حداقل یک تصویر امن، مشخصات لازم و بازبینی مدیر انتشار نیاز است.</p>
        <button className="button button-primary" type="submit" disabled={busyKey === 'create'}>{busyKey === 'create' ? 'در حال ساخت…' : 'ذخیرهٔ پیش‌نویس'}</button>
      </form>
    </details> : <p className="permission-note">نقش {user.role} اجازهٔ ساخت محتوا ندارد.</p>}

    <section className="admin-section-card" aria-labelledby="product-list-title">
      <div className="admin-section-heading"><div><span className="eyebrow">فهرست داخلی</span><h2 id="product-list-title">محصولات و وضعیت انتشار</h2></div><span className="sample-count">{new Intl.NumberFormat('fa-IR').format(products.length)} رکورد</span></div>
      {products.length ? <div className="admin-product-list">{products.map((product) => <article className="admin-product-row" key={product.id}>
        <div className="admin-product-main"><div className={`admin-status-dot state-${product.status.toLowerCase()}`} aria-hidden="true" /><div><div className="admin-product-title-row"><h3>{product.title}</h3><span className={`status-badge state-${product.status.toLowerCase()}`}>{statusName(product.status)}</span></div><p>{product.brand.name} · {product.category.name} · <bdi>{product.slug}</bdi></p><div className="admin-variant-list">{product.variants.map((variant) => <div key={variant.id}><span>{variant.label} · <bdi>{variant.sku}</bdi>{variant.isDefault ? ' · پیش‌فرض' : ''}</span><b>{variant.price ? `${new Intl.NumberFormat('fa-IR').format(BigInt(variant.price.display.amount))} تومان · ساختگی` : 'قیمت ثبت نشده'}</b></div>)}</div><p className="media-count">{product.media.length} تصویر · انتشار به‌معنی موجودی نیست</p></div></div>
        <div className="admin-row-actions">
          {canSubmit && (product.status === 'DRAFT' || product.status === 'ARCHIVED') ? <button className="button button-secondary button-small" disabled={Boolean(busyKey)} onClick={() => perform(product.id, () => request(`/api/v1/admin/catalog/products/${product.id}/submit-for-review`, 'POST', { reason: 'بازبینی دادهٔ نمونه' }), 'برای بازبینی ارسال شد.')}>ارسال برای بازبینی</button> : null}
          {canPublish && product.status === 'IN_REVIEW' ? <button className="button button-primary button-small" disabled={Boolean(busyKey)} onClick={() => perform(product.id, () => request(`/api/v1/admin/catalog/products/${product.id}/publish`, 'POST', { reason: 'انتشار نمونه برای آزمون رابط' }), 'رکورد در کاتالوگ عمومی منتشر شد.')}>انتشار</button> : null}
          {canArchive && product.status !== 'ARCHIVED' ? <button className="button button-danger button-small" disabled={Boolean(busyKey)} onClick={() => perform(product.id, () => request(`/api/v1/admin/catalog/products/${product.id}/archive`, 'POST', { reason: 'بایگانی رکورد آزمایشی' }), 'رکورد بایگانی شد.')}>بایگانی</button> : null}
        </div>
        {canPrice && product.variants[0] ? <details className="admin-inline-form"><summary>ثبت نسخهٔ قیمت جدید</summary><form onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const priceToman = String(data.get('priceToman') ?? '');
          const reason = String(data.get('reason') ?? '');
          void perform(`price-${product.id}`, () => request(`/api/v1/admin/catalog/products/${product.id}/variants/${product.variants[0].id}/price`, 'POST', { priceToman, reason }), 'نسخهٔ قیمت ثبت شد.');
        }}><label className="field"><span>قیمت تومان</span><input required name="priceToman" inputMode="numeric" pattern="[0-9۰-۹٠-٩]{1,15}" defaultValue={product.variants[0].price?.display.amount ?? ''} /></label><label className="field"><span>دلیل تغییر</span><input required name="reason" minLength={5} maxLength={240} defaultValue="بازبینی دادهٔ ساختگی" /></label><button className="button button-secondary button-small" type="submit" disabled={Boolean(busyKey)}>ثبت تاریخچه</button></form></details> : null}
        {canCreate ? product.status !== 'PUBLISHED' ? <form className="admin-upload-form" onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = new FormData(form);
          const file = data.get('file');
          if (!(file instanceof File) || !file.size) { setError('برای انتشار، JPEG، PNG یا WebP تصویر انتخاب کنید.'); return; }
          data.set('altText', String(data.get('altText') || `تصویرسازی ساختگی ${product.title}`));
          data.set('isPrimary', 'true');
          void perform(`upload-${product.id}`, () => request(`/api/v1/admin/catalog/products/${product.id}/media`, 'POST', undefined, data), 'تصویر re-encode و در مسیر خصوصی توسعه ذخیره شد.');
          form.reset();
        }}><label className="field"><span>تصویر محصول · حداکثر ۵ مگابایت</span><input required type="file" name="file" accept="image/jpeg,image/png,image/webp" /></label><label className="field"><span>متن جایگزین</span><input name="altText" required minLength={4} maxLength={240} defaultValue={`تصویر ساختگی ${product.title}`} /></label><button className="button button-secondary button-small" type="submit" disabled={Boolean(busyKey)}>بارگذاری تصویر امن</button></form> : null : null}
      </article>)}</div> : <div className="empty-state"><h3>هنوز محصولی ثبت نشده است.</h3><p>دادهٔ synthetic محلی پس از اجرای seed در اینجا نمایش داده می‌شود.</p></div>}
    </section>
    <div className="admin-footer-links"><Link href="/">دیدن کاتالوگ عمومی</Link><a href="/api/docs" target="_blank" rel="noreferrer">OpenAPI</a><span>مدیریت واقعی تولید نیازمند بازبینی امنیت و سیاست‌های مالک است.</span></div>
  </div>;
}
