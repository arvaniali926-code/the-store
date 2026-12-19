'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { buildSupplierCostPayload, buildSupplierSnapshotPayload } from '@/lib/admin-inventory';

interface AdminUser { role: string; permissions: string[] }
interface SupplierCategory { id: string; key: string; name: string; isActive: boolean; supplierCount?: number }
interface Snapshot { id: string; quantity: number | null; source: string; reportedAt: string | null; receivedAt: string; verificationStatus: string; verifiedAt: string | null; reviewerId: string | null; notes: string | null; freshness: string }
interface SupplierOffer {
  id: string; supplierId: string; variantId: string; supplierSku: string | null; isActive: boolean; customerOrderable: boolean; leadTimeDays: number | null;
  purchaseAmount: string | null; purchaseCurrencyCode: string | null; purchaseUpdatedAt: string | null; variant: { id: string; sku: string; label: string; product: { title: string; slug: string } };
  costHistoryCount: number; latestSnapshot: Snapshot | null;
}
interface SupplierRecord {
  id: string; name: string; legalName: string | null; contactName: string | null; email: string | null; phone: string | null; address: string | null; paymentTerms: string | null; privateNotes: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED'; categoryId: string | null; category: SupplierCategory | null; offerCount: number; offers?: SupplierOffer[];
}
interface VariantOption { id: string; sku: string; label: string; product: { title: string } }
interface CostVersion { id: string; previousAmount: string | null; previousCurrencyCode: string | null; newAmount: string; newCurrencyCode: string; source: string; actorId: string | null; reason: string; createdAt: string }
interface PageResult<T> { items: T[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } }
interface ApiError { error?: { message?: string | string[] } }

function csrfToken() {
  const prefix = 'store_admin_csrf=';
  const cookie = document.cookie.split('; ').find((entry) => entry.startsWith(prefix));
  return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : '';
}
function messageOf(value: ApiError | null) {
  const message = value?.error?.message;
  return Array.isArray(message) ? message.join(' ') : message || 'درخواست انجام نشد.';
}
async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const headers: Record<string, string> = { accept: 'application/json' };
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (method !== 'GET') headers['x-csrf-token'] = csrfToken();
  const response = await fetch(path, { method, credentials: 'same-origin', cache: 'no-store', headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  let payload: T & ApiError;
  try { payload = await response.json() as T & ApiError; } catch { payload = {} as T & ApiError; }
  if (!response.ok) throw new Error(messageOf(payload));
  return payload;
}
function statusLabel(status: string) {
  return ({ ACTIVE: 'فعال', INACTIVE: 'غیرفعال', ARCHIVED: 'بایگانی‌شده', VERIFIED: 'تأییدشده', UNVERIFIED: 'تأییدنشده', REJECTED: 'ردشده', FRESH: 'تازه', STALE: 'کهنه', UNKNOWN: 'نامعلوم', TTL_UNCONFIGURED: 'مهلت تازگی تنظیم نشده' } as Record<string, string>)[status] ?? status;
}
function localDate(value: string | null | undefined) { return value ? new Date(value).toLocaleString('fa-IR') : 'ثبت نشده'; }

export function AdminSupplierPanel() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const [categories, setCategories] = useState<SupplierCategory[]>([]);
  const [variants, setVariants] = useState<VariantOption[]>([]);
  const [selected, setSelected] = useState<SupplierRecord | null>(null);
  const [query, setQuery] = useState('');
  const [draftQuery, setDraftQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<PageResult<SupplierRecord>['pagination'] | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [supplierForm, setSupplierForm] = useState({ name: '', legalName: '', contactName: '', email: '', phone: '', address: '', paymentTerms: '', privateNotes: '', categoryId: '' });
  const [newSupplier, setNewSupplier] = useState({ name: '', categoryId: '', contactName: '', email: '', phone: '' });
  const [newCategory, setNewCategory] = useState({ key: '', name: '' });
  const [statusReason, setStatusReason] = useState('بازبینی اطلاعات تأمین‌کننده');
  const [offerForm, setOfferForm] = useState({ variantId: '', supplierSku: '', purchaseAmount: '', purchaseCurrencyCode: 'IRR', reason: '', customerOrderable: false });
  const [costDrafts, setCostDrafts] = useState<Record<string, { amount: string; currencyCode: string; reason: string }>>({});
  const [snapshotDrafts, setSnapshotDrafts] = useState<Record<string, { quantity: string; source: string; notes: string; reportedAt: string }>>({});
  const [costHistories, setCostHistories] = useState<Record<string, CostVersion[]>>({});
  const [snapshotHistories, setSnapshotHistories] = useState<Record<string, Snapshot[]>>({});
  const [expandedCost, setExpandedCost] = useState('');
  const [expandedSnapshots, setExpandedSnapshots] = useState('');

  const canWrite = Boolean(user?.permissions.includes('supplier:write'));
  const canCost = Boolean(user?.permissions.includes('supplier:cost:write'));
  const canReviewSnapshots = Boolean(user?.permissions.includes('supplier:stock:write') || user?.permissions.includes('inventory:write'));

  const loadList = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: '20', sort: 'name' });
      if (query) params.set('q', query);
      if (statusFilter) params.set('status', statusFilter);
      const result = await api<PageResult<SupplierRecord>>(`/api/v1/admin/suppliers?${params}`);
      setSuppliers(result.items); setPagination(result.pagination);
      if (selected && !result.items.some((item) => item.id === selected.id)) setSelected(null);
    } catch (caught) {
      setSuppliers([]); setPagination(null); setSelected(null);
      setError(caught instanceof Error ? caught.message : 'دریافت تأمین‌کنندگان ناموفق بود.');
    }
    finally { setLoading(false); }
  }, [page, query, statusFilter, selected]);

  const loadSupplier = useCallback(async (id: string) => {
    setError('');
    try {
      const record = await api<SupplierRecord>(`/api/v1/admin/suppliers/${id}`);
      setSelected(record);
      setSupplierForm({ name: record.name, legalName: record.legalName ?? '', contactName: record.contactName ?? '', email: record.email ?? '', phone: record.phone ?? '', address: record.address ?? '', paymentTerms: record.paymentTerms ?? '', privateNotes: record.privateNotes ?? '', categoryId: record.categoryId ?? '' });
    } catch (caught) {
      setSelected(null);
      setError(caught instanceof Error ? caught.message : 'جزئیات تأمین‌کننده دریافت نشد.');
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function initialize() {
      setLoading(true);
      try {
        const me = await api<{ user: AdminUser }>('/api/v1/admin/auth/me');
        if (cancelled) return;
        setUser(me.user);
        if (!me.user.permissions.includes('supplier:read')) { setLoading(false); return; }
        const [categoryData, variantData] = await Promise.all([
          api<{ items: SupplierCategory[] }>('/api/v1/admin/suppliers/categories'),
          api<PageResult<VariantOption>>('/api/v1/admin/suppliers/variants?pageSize=100'),
        ]);
        if (!cancelled) { setCategories(categoryData.items); setVariants(variantData.items); }
      } catch (caught) { if (!cancelled) setError(caught instanceof Error ? caught.message : 'ورود مدیر لازم است.'); }
      finally { if (!cancelled) setLoading(false); }
    }
    void initialize();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => { if (user?.permissions.includes('supplier:read')) void loadList(); }, [user, loadList]);

  async function submitCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy('create'); setError(''); setNotice('');
    try {
      const result = await api<SupplierRecord>('/api/v1/admin/suppliers', 'POST', { ...newSupplier, categoryId: newSupplier.categoryId || undefined, contactName: newSupplier.contactName || undefined, email: newSupplier.email || undefined, phone: newSupplier.phone || undefined });
      setNewSupplier({ name: '', categoryId: '', contactName: '', email: '', phone: '' });
      setNotice('تأمین‌کننده ثبت شد و برای جلوگیری از استفادهٔ ناخواسته غیرفعال است.');
      await loadList(); await loadSupplier(result.id);
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'ثبت تأمین‌کننده انجام نشد.'); }
    finally { setBusy(''); }
  }

  async function submitCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy('category'); setError('');
    try {
      await api('/api/v1/admin/suppliers/categories', 'POST', newCategory);
      setNewCategory({ key: '', name: '' });
      setCategories((await api<{ items: SupplierCategory[] }>('/api/v1/admin/suppliers/categories')).items);
      setNotice('دستهٔ توسعه‌پذیر ثبت شد.');
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'ثبت دسته انجام نشد.'); }
    finally { setBusy(''); }
  }

  async function saveSupplier(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!selected) return;
    setBusy('supplier-save'); setError(''); setNotice('');
    try {
      await api(`/api/v1/admin/suppliers/${selected.id}`, 'PATCH', { ...supplierForm, categoryId: supplierForm.categoryId || null, email: supplierForm.email || undefined, phone: supplierForm.phone || undefined });
      setNotice('اطلاعات تأمین‌کننده ذخیره شد.'); await loadSupplier(selected.id); await loadList();
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'ذخیره انجام نشد.'); }
    finally { setBusy(''); }
  }

  async function changeStatus(status: 'ACTIVE' | 'INACTIVE') {
    if (!selected) return;
    setBusy('status'); setError(''); setNotice('');
    try {
      await api(`/api/v1/admin/suppliers/${selected.id}/status`, 'PATCH', { status, reason: statusReason });
      setNotice(status === 'ACTIVE' ? 'تأمین‌کننده فعال شد.' : 'تأمین‌کننده غیرفعال شد.'); await loadSupplier(selected.id); await loadList();
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'تغییر وضعیت انجام نشد.'); }
    finally { setBusy(''); }
  }

  async function archiveSupplier() {
    if (!selected || !window.confirm('تأمین‌کننده به‌صورت نرم‌افزاری بایگانی شود؟ تاریخچه حذف نمی‌شود.')) return;
    setBusy('archive'); setError('');
    try {
      await api(`/api/v1/admin/suppliers/${selected.id}/archive`, 'POST', { reason: statusReason });
      setNotice('تأمین‌کننده بایگانی شد؛ داده‌ها و تاریخچه حفظ شده‌اند.'); await loadSupplier(selected.id); await loadList();
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'بایگانی انجام نشد.'); }
    finally { setBusy(''); }
  }

  async function submitOffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!selected) return;
    setBusy('offer'); setError('');
    try {
      await api(`/api/v1/admin/suppliers/${selected.id}/offers`, 'POST', {
        variantId: offerForm.variantId, supplierSku: offerForm.supplierSku || undefined,
        customerOrderable: offerForm.customerOrderable,
        purchaseAmount: offerForm.purchaseAmount || undefined,
        purchaseCurrencyCode: offerForm.purchaseAmount ? offerForm.purchaseCurrencyCode : undefined,
        source: 'admin-entry', reason: offerForm.reason || undefined,
      });
      setOfferForm({ variantId: '', supplierSku: '', purchaseAmount: '', purchaseCurrencyCode: 'IRR', reason: '', customerOrderable: false });
      setNotice('پیشنهاد به پیکربندی دقیق متصل شد؛ قیمت خرید از قیمت فروش جداست.'); await loadSupplier(selected.id);
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'ثبت پیشنهاد انجام نشد.'); }
    finally { setBusy(''); }
  }

  async function updateOffer(offer: SupplierOffer, patch: Record<string, unknown>) {
    if (!selected) return;
    setBusy(`offer-${offer.id}`); setError('');
    try { await api(`/api/v1/admin/suppliers/${selected.id}/offers/${offer.id}`, 'PATCH', patch); await loadSupplier(selected.id); }
    catch (caught) { setError(caught instanceof Error ? caught.message : 'به‌روزرسانی پیشنهاد ناموفق بود.'); }
    finally { setBusy(''); }
  }

  async function changeCost(event: FormEvent<HTMLFormElement>, offer: SupplierOffer) {
    event.preventDefault(); if (!selected) return;
    const draft = costDrafts[offer.id]; if (!draft) return;
    setBusy(`cost-${offer.id}`); setError('');
    try {
      await api(`/api/v1/admin/suppliers/${selected.id}/offers/${offer.id}/cost`, 'PATCH', buildSupplierCostPayload({ amount: draft.amount, currencyCode: draft.currencyCode, reason: draft.reason }));
      setCostDrafts((current) => ({ ...current, [offer.id]: { ...current[offer.id], amount: '', reason: '' } }));
      setNotice('هزینهٔ خرید با رقم دقیق ذخیره شد و نسخهٔ قبلی تغییرناپذیر باقی ماند.'); await loadSupplier(selected.id);
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'ثبت تاریخچهٔ هزینه ناموفق بود.'); }
    finally { setBusy(''); }
  }

  async function toggleCostHistory(offer: SupplierOffer) {
    if (!selected) return;
    if (expandedCost === offer.id) { setExpandedCost(''); return; }
    setExpandedCost(offer.id);
    if (costHistories[offer.id]) return;
    try {
      const result = await api<PageResult<CostVersion>>(`/api/v1/admin/suppliers/${selected.id}/offers/${offer.id}/cost-history?pageSize=50`);
      setCostHistories((current) => ({ ...current, [offer.id]: result.items }));
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'تاریخچه دریافت نشد.'); }
  }

  async function submitSnapshot(event: FormEvent<HTMLFormElement>, offer: SupplierOffer) {
    event.preventDefault(); if (!selected) return;
    const draft = snapshotDrafts[offer.id] ?? { quantity: '', source: '', notes: '', reportedAt: '' };
    setBusy(`snapshot-${offer.id}`); setError('');
    try {
      await api(`/api/v1/admin/suppliers/${selected.id}/offers/${offer.id}/snapshots`, 'POST', buildSupplierSnapshotPayload(draft));
      setSnapshotDrafts((current) => ({ ...current, [offer.id]: { quantity: '', source: '', notes: '', reportedAt: '' } }));
      setNotice('گزارش جداگانهٔ تأمین‌کننده ثبت شد؛ تا بازبینی تأییدنشده و از موجودی فیزیکی مستقل است.'); await loadSupplier(selected.id);
      if (expandedSnapshots === offer.id) await loadSnapshots(offer);
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'ثبت snapshot انجام نشد.'); }
    finally { setBusy(''); }
  }

  async function loadSnapshots(offer: SupplierOffer) {
    if (!selected) return;
    try {
      const result = await api<PageResult<Snapshot>>(`/api/v1/admin/suppliers/${selected.id}/offers/${offer.id}/snapshots?pageSize=50`);
      setSnapshotHistories((current) => ({ ...current, [offer.id]: result.items }));
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'تاریخچهٔ موجودی تأمین‌کننده دریافت نشد.'); }
  }

  async function toggleSnapshots(offer: SupplierOffer) {
    if (expandedSnapshots === offer.id) { setExpandedSnapshots(''); return; }
    setExpandedSnapshots(offer.id); await loadSnapshots(offer);
  }

  async function reviewSnapshot(offer: SupplierOffer, snapshot: Snapshot, status: 'VERIFIED' | 'REJECTED') {
    if (!selected) return;
    setBusy(`review-${snapshot.id}`); setError('');
    try {
      await api(`/api/v1/admin/suppliers/${selected.id}/offers/${offer.id}/snapshots/${snapshot.id}/review`, 'POST', { status, notes: snapshot.notes ?? '' });
      await loadSupplier(selected.id); await loadSnapshots(offer);
      setNotice(status === 'VERIFIED' ? 'گزارش با نام بازبین و زمان ثبت تأیید شد؛ تازگی همچنان مستقل بررسی می‌شود.' : 'گزارش رد شد و در تاریخچه باقی ماند.');
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'بازبینی snapshot انجام نشد.'); }
    finally { setBusy(''); }
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setQuery(draftQuery.trim()); setPage(1); }

  if (loading && !user) return <div className="shell page-shell"><div className="admin-state" role="status">در حال دریافت وضعیت نشست مدیر…</div></div>;
  if (!user) return <div className="shell page-shell"><div className="admin-state admin-error" role="alert">{error || 'برای مشاهدهٔ این بخش ابتدا وارد مدیریت شوید.'}<Link className="button button-outline" href="/admin/login">ورود مدیر</Link></div></div>;
  if (!user.permissions.includes('supplier:read')) return <div className="shell page-shell"><div className="admin-state admin-error" role="alert">این نقش دسترسی مشاهدهٔ اطلاعات تأمین‌کننده را ندارد. دسترسی هزینهٔ خرید جداگانه محدود شده است.<Link href="/admin">بازگشت به مدیریت</Link></div></div>;

  return <div className="shell page-shell admin-domain-page">
    <nav className="admin-domain-nav" aria-label="بخش‌های مدیریت"><Link href="/admin">نمای کلی</Link><Link href="/admin/operations/orders">سفارش‌ها</Link><Link href="/admin/operations/customers">مشتریان</Link><Link href="/admin/catalog">کاتالوگ</Link><Link href="/admin/suppliers" aria-current="page">تأمین‌کنندگان</Link><Link href="/admin/inventory">موجودی</Link><Link href="/admin/commerce">پرداخت و ارسال</Link></nav>
    <header className="page-heading admin-domain-heading"><div><span className="eyebrow">مدیریت تأمین‌کنندگان · اطلاعات خصوصی مدیر</span><h1>تأمین‌کننده و پیشنهاد خرید</h1><p>هزینهٔ خرید با ارز و تاریخچهٔ مستقل نگهداری می‌شود؛ گزارش تأمین‌کننده هرگز رسید فیزیکی فروشگاه نیست.</p></div><span className="sample-count">بدون اتصال زنده</span></header>
    {error ? <div className="admin-alert admin-alert-error" role="alert">{error}</div> : null}
    {notice ? <div className="admin-alert admin-alert-success" role="status">{notice}</div> : null}
    <div className="admin-domain-grid supplier-domain-grid">
      <aside className="admin-domain-sidebar">
        <section className="admin-domain-card">
          <div className="admin-card-heading"><div><span className="eyebrow">فهرست</span><h2>تأمین‌کنندگان</h2></div><span className="admin-count">{pagination?.total ?? suppliers.length}</span></div>
          <form className="admin-inline-search" onSubmit={submitSearch}><label className="sr-only" htmlFor="supplier-search">جست‌وجوی تأمین‌کننده</label><input id="supplier-search" value={draftQuery} onChange={(event) => setDraftQuery(event.target.value)} placeholder="نام، تماس، ایمیل…" /><button className="button button-outline" type="submit">جست‌وجو</button></form>
          <label className="admin-field"><span>وضعیت</span><select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}><option value="">همه</option><option value="ACTIVE">فعال</option><option value="INACTIVE">غیرفعال</option><option value="ARCHIVED">بایگانی‌شده</option></select></label>
          {loading ? <p className="admin-muted" role="status">در حال بارگذاری فهرست…</p> : suppliers.length ? <div className="admin-list" aria-label="فهرست تأمین‌کنندگان">{suppliers.map((supplier) => <button className={`admin-list-item ${selected?.id === supplier.id ? 'is-selected' : ''}`} type="button" key={supplier.id} onClick={() => void loadSupplier(supplier.id)}><span><strong>{supplier.name}</strong><small>{supplier.category?.name ?? 'بدون دسته'} · {supplier.offerCount} پیشنهاد</small></span><span className={`status-pill status-${supplier.status.toLowerCase()}`}>{statusLabel(supplier.status)}</span></button>)}</div> : <div className="admin-empty"><strong>تأمین‌کننده‌ای پیدا نشد.</strong><span>جست‌وجو را پاک کنید یا رکورد جدید بسازید.</span></div>}
          {pagination && pagination.totalPages > 1 ? <div className="admin-pagination"><button disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>قبلی</button><span>صفحه {page} از {pagination.totalPages}</span><button disabled={page >= pagination.totalPages} onClick={() => setPage((value) => value + 1)}>بعدی</button></div> : null}
        </section>
        {canWrite ? <section className="admin-domain-card">
          <div className="admin-card-heading"><div><span className="eyebrow">رکورد جدید</span><h2>ثبت تأمین‌کننده</h2></div></div>
          <form className="admin-domain-form" onSubmit={submitCreate}>
            <label className="admin-field"><span>نام نمایشی *</span><input required minLength={2} maxLength={160} value={newSupplier.name} onChange={(event) => setNewSupplier({ ...newSupplier, name: event.target.value })} /></label>
            <label className="admin-field"><span>دسته</span><select value={newSupplier.categoryId} onChange={(event) => setNewSupplier({ ...newSupplier, categoryId: event.target.value })}><option value="">بدون دسته</option>{categories.filter((item) => item.isActive).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <label className="admin-field"><span>نام رابط</span><input maxLength={120} value={newSupplier.contactName} onChange={(event) => setNewSupplier({ ...newSupplier, contactName: event.target.value })} /></label>
            <label className="admin-field"><span>ایمیل خصوصی</span><input type="email" maxLength={254} value={newSupplier.email} onChange={(event) => setNewSupplier({ ...newSupplier, email: event.target.value })} /></label>
            <label className="admin-field"><span>تلفن خصوصی</span><input maxLength={40} value={newSupplier.phone} onChange={(event) => setNewSupplier({ ...newSupplier, phone: event.target.value })} /></label>
            <button className="button button-primary" disabled={busy === 'create'} type="submit">{busy === 'create' ? 'در حال ثبت…' : 'ثبت به‌صورت غیرفعال'}</button>
          </form>
        </section> : null}
        {canWrite ? <section className="admin-domain-card">
          <div className="admin-card-heading"><div><span className="eyebrow">دسته‌بندی قابل توسعه</span><h2>دستهٔ تازه</h2></div></div>
          <form className="admin-domain-form" onSubmit={submitCategory}><label className="admin-field"><span>کلید لاتین</span><input required pattern="[a-z0-9][a-z0-9-]{1,79}" maxLength={80} value={newCategory.key} onChange={(event) => setNewCategory({ ...newCategory, key: event.target.value })} /></label><label className="admin-field"><span>نام فارسی</span><input required minLength={2} maxLength={120} value={newCategory.name} onChange={(event) => setNewCategory({ ...newCategory, name: event.target.value })} /></label><button className="button button-outline" disabled={busy === 'category'}>افزودن دسته</button></form>
        </section> : null}
      </aside>

      <section className="admin-domain-main" aria-live="polite">
        {!selected ? <div className="admin-domain-card admin-empty-large"><span className="admin-empty-icon" aria-hidden="true">↙</span><h2>یک تأمین‌کننده انتخاب کنید</h2><p>اطلاعات تماس، وضعیت، پیشنهادهای دقیق هر variant، هزینه و تاریخچهٔ موجودی گزارش‌شده در این بخش قابل بررسی است.</p></div> : <>
          <section className="admin-domain-card">
            <div className="admin-card-heading"><div><span className="eyebrow">پروندهٔ مدیریتی · {selected.category?.name ?? 'بدون دسته'}</span><h2>{selected.name}</h2></div><span className={`status-pill status-${selected.status.toLowerCase()}`}>{statusLabel(selected.status)}</span></div>
            <div className="admin-privacy-note"><strong>فقط در API مدیر</strong><span>نشانی، تماس، شرایط تجاری و هزینهٔ خرید به API عمومی کاتالوگ راه ندارند.</span></div>
            {canWrite ? <form className="admin-domain-form admin-form-grid" onSubmit={saveSupplier}>
              <label className="admin-field"><span>نام</span><input required value={supplierForm.name} onChange={(event) => setSupplierForm({ ...supplierForm, name: event.target.value })} /></label>
              <label className="admin-field"><span>نام حقوقی</span><input value={supplierForm.legalName} onChange={(event) => setSupplierForm({ ...supplierForm, legalName: event.target.value })} /></label>
              <label className="admin-field"><span>دسته</span><select value={supplierForm.categoryId} onChange={(event) => setSupplierForm({ ...supplierForm, categoryId: event.target.value })}><option value="">بدون دسته</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}{item.isActive ? '' : ' · غیرفعال'}</option>)}</select></label>
              <label className="admin-field"><span>نام رابط</span><input value={supplierForm.contactName} onChange={(event) => setSupplierForm({ ...supplierForm, contactName: event.target.value })} /></label>
              <label className="admin-field"><span>ایمیل خصوصی</span><input type="email" value={supplierForm.email} onChange={(event) => setSupplierForm({ ...supplierForm, email: event.target.value })} /></label>
              <label className="admin-field"><span>تلفن خصوصی</span><input value={supplierForm.phone} onChange={(event) => setSupplierForm({ ...supplierForm, phone: event.target.value })} /></label>
              <label className="admin-field"><span>نشانی خصوصی</span><input value={supplierForm.address} onChange={(event) => setSupplierForm({ ...supplierForm, address: event.target.value })} /></label>
              <label className="admin-field"><span>شرایط تجاری خصوصی</span><input value={supplierForm.paymentTerms} onChange={(event) => setSupplierForm({ ...supplierForm, paymentTerms: event.target.value })} /></label>
              <label className="admin-field admin-field-wide"><span>یادداشت خصوصی</span><textarea rows={3} value={supplierForm.privateNotes} onChange={(event) => setSupplierForm({ ...supplierForm, privateNotes: event.target.value })} /></label>
              <button className="button button-primary" disabled={busy === 'supplier-save'}>ذخیرهٔ اطلاعات</button>
            </form> : <p>{selected.contactName ?? 'رابط ثبت نشده'} · {selected.email ?? 'ایمیل ثبت نشده'} · {selected.phone ?? 'تلفن ثبت نشده'}</p>}
            {canWrite && selected.status !== 'ARCHIVED' ? <div className="admin-action-row"><label className="admin-field admin-reason"><span>دلیل تغییر وضعیت / بایگانی</span><input value={statusReason} onChange={(event) => setStatusReason(event.target.value)} /></label><button className="button button-outline" disabled={Boolean(busy)} onClick={() => void changeStatus(selected.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE')}>{selected.status === 'ACTIVE' ? 'غیرفعال‌سازی' : 'فعال‌سازی'}</button><button className="button button-danger" disabled={Boolean(busy)} onClick={() => void archiveSupplier()}>بایگانی نرم</button></div> : null}
          </section>

          <section className="admin-domain-card">
            <div className="admin-card-heading"><div><span className="eyebrow">پیشنهادهای مرتبط با محصول دقیق</span><h2>پیشنهاد خرید</h2></div><span className="admin-count">{selected.offers?.length ?? 0}</span></div>
            <p className="admin-muted">هر پیشنهاد به پیکربندی منتشرشدهٔ مشخص متصل است. رقم خرید از قیمت فروش جداست و به‌صورت رشتهٔ ده‌دهی دقیق ذخیره می‌شود.</p>
            {selected.offers?.length ? <div className="admin-offer-list">{selected.offers.map((offer) => <article className="admin-offer-card" key={offer.id}>
              <div className="admin-offer-top"><div><h3>{offer.variant.product.title}</h3><p>{offer.variant.label} · SKU فروشگاه: <bdi>{offer.variant.sku}</bdi>{offer.supplierSku ? <> · کد تأمین‌کننده: <bdi>{offer.supplierSku}</bdi></> : null}</p></div><span className={`status-pill ${offer.isActive ? 'status-active' : 'status-inactive'}`}>{offer.isActive ? 'فعال' : 'غیرفعال'}</span></div>
              <div className="admin-offer-metrics"><div><span>هزینهٔ خرید ثبت‌شده</span><strong><bdi>{offer.purchaseAmount ?? 'ثبت نشده'}</bdi> {offer.purchaseCurrencyCode ?? ''}</strong></div><div><span>آخرین گزارش تأمین‌کننده</span><strong>{offer.latestSnapshot ? <>{offer.latestSnapshot.quantity ?? 'نامعلوم'} · {statusLabel(offer.latestSnapshot.freshness)}</> : 'گزارشی ثبت نشده'}</strong></div><div><span>سیاست سفارش مشتری</span><strong>{offer.customerOrderable ? 'درخواست بررسی‌شده' : 'خاموش'}</strong></div></div>
              {canWrite ? <div className="admin-action-row"><button className="button button-outline" disabled={Boolean(busy)} onClick={() => void updateOffer(offer, { isActive: !offer.isActive })}>{offer.isActive ? 'غیرفعال‌کردن پیشنهاد' : 'فعال‌کردن پیشنهاد'}</button><button className="button button-outline" disabled={Boolean(busy)} onClick={() => void updateOffer(offer, { customerOrderable: !offer.customerOrderable })}>{offer.customerOrderable ? 'بستن اجازهٔ orderable' : 'فعال‌سازی پرچم orderable'}</button><span className="admin-muted">فعال‌سازی عمومی همچنین به سیاست سراسری و snapshot تازه/تأییدشده نیاز دارد.</span></div> : null}
              {canCost ? <form className="admin-inline-cost" onSubmit={(event) => void changeCost(event, offer)}><label className="admin-field"><span>هزینهٔ خرید جدید · رقم دقیق</span><input required inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,8})?" value={costDrafts[offer.id]?.amount ?? ''} onChange={(event) => setCostDrafts((current) => ({ ...current, [offer.id]: { amount: event.target.value, currencyCode: current[offer.id]?.currencyCode ?? offer.purchaseCurrencyCode ?? 'IRR', reason: current[offer.id]?.reason ?? '' } }))} /></label><label className="admin-field"><span>ارز</span><input required pattern="[A-Z]{3}" maxLength={3} value={costDrafts[offer.id]?.currencyCode ?? offer.purchaseCurrencyCode ?? 'IRR'} onChange={(event) => setCostDrafts((current) => ({ ...current, [offer.id]: { amount: current[offer.id]?.amount ?? '', currencyCode: event.target.value.toUpperCase(), reason: current[offer.id]?.reason ?? '' } }))} /></label><label className="admin-field"><span>دلیل نسخهٔ جدید</span><input required minLength={3} value={costDrafts[offer.id]?.reason ?? ''} onChange={(event) => setCostDrafts((current) => ({ ...current, [offer.id]: { amount: current[offer.id]?.amount ?? '', currencyCode: current[offer.id]?.currencyCode ?? offer.purchaseCurrencyCode ?? 'IRR', reason: event.target.value } }))} /></label><button className="button button-primary" disabled={busy === `cost-${offer.id}`}>{busy === `cost-${offer.id}` ? 'در حال ثبت…' : 'ثبت هزینه و نسخه'}</button></form> : null}
              <div className="admin-history-actions"><button className="button button-link" onClick={() => void toggleCostHistory(offer)} aria-expanded={expandedCost === offer.id}>تاریخچهٔ هزینهٔ خرید ({offer.costHistoryCount})</button><button className="button button-link" onClick={() => void toggleSnapshots(offer)} aria-expanded={expandedSnapshots === offer.id}>تاریخچهٔ گزارش موجودی تأمین‌کننده</button></div>
              {expandedCost === offer.id ? <div className="admin-history-table" role="region" aria-label="تاریخچهٔ هزینهٔ خرید" aria-live="polite" tabIndex={0}>{costHistories[offer.id] ? costHistories[offer.id].length ? <table><thead><tr><th>زمان</th><th>قبلی</th><th>جدید</th><th>منبع / دلیل</th></tr></thead><tbody>{costHistories[offer.id].map((entry) => <tr key={entry.id}><td>{localDate(entry.createdAt)}</td><td><bdi>{entry.previousAmount ?? '—'} {entry.previousCurrencyCode ?? ''}</bdi></td><td><bdi>{entry.newAmount} {entry.newCurrencyCode}</bdi></td><td>{entry.source} · {entry.reason}</td></tr>)}</tbody></table> : <p className="admin-muted">تاریخچه‌ای ثبت نشده است.</p> : <p className="admin-muted" role="status">در حال دریافت تاریخچه…</p>}</div> : null}
              {expandedSnapshots === offer.id ? <div className="admin-snapshot-history"><h4>گزارش‌های انبار تأمین‌کننده · هرگز به موجودی فیزیکی اضافه نمی‌شود</h4>{snapshotHistories[offer.id] ? snapshotHistories[offer.id].length ? snapshotHistories[offer.id].map((snapshot) => <div className="admin-snapshot-row" key={snapshot.id}><div><strong>{snapshot.quantity ?? 'نامعلوم'} · {statusLabel(snapshot.verificationStatus)} · {statusLabel(snapshot.freshness)}</strong><span>{snapshot.source} · گزارش: {localDate(snapshot.reportedAt)} · دریافت: {localDate(snapshot.receivedAt)}</span>{snapshot.notes ? <small>{snapshot.notes}</small> : null}</div>{canReviewSnapshots && snapshot.verificationStatus === 'UNVERIFIED' ? <div className="admin-action-row"><button className="button button-outline" disabled={Boolean(busy)} onClick={() => void reviewSnapshot(offer, snapshot, 'VERIFIED')}>تأیید</button><button className="button button-danger" disabled={Boolean(busy)} onClick={() => void reviewSnapshot(offer, snapshot, 'REJECTED')}>رد</button></div> : snapshot.reviewerId ? <small>بازبین ثبت‌شده: {snapshot.reviewerId}</small> : null}</div>) : <p className="admin-muted">گزارشی ثبت نشده است.</p> : <p role="status">در حال بارگذاری تاریخچه…</p>}</div> : null}
              {canReviewSnapshots && offer.isActive && selected.status === 'ACTIVE' ? <form className="admin-snapshot-form" onSubmit={(event) => void submitSnapshot(event, offer)}><strong>ثبت گزارش دستی · بدون اتصال زنده</strong><label className="admin-field"><span>تعداد گزارش‌شده (خالی = نامعلوم)</span><input type="number" min="0" step="1" value={snapshotDrafts[offer.id]?.quantity ?? ''} onChange={(event) => setSnapshotDrafts((current) => ({ ...current, [offer.id]: { quantity: event.target.value, source: current[offer.id]?.source ?? '', notes: current[offer.id]?.notes ?? '', reportedAt: current[offer.id]?.reportedAt ?? '' } }))} /></label><label className="admin-field"><span>منبع گزارش</span><input required minLength={2} maxLength={120} placeholder="مثلاً تماس دستی / فایل نمونه" value={snapshotDrafts[offer.id]?.source ?? ''} onChange={(event) => setSnapshotDrafts((current) => ({ ...current, [offer.id]: { quantity: current[offer.id]?.quantity ?? '', source: event.target.value, notes: current[offer.id]?.notes ?? '', reportedAt: current[offer.id]?.reportedAt ?? '' } }))} /></label><label className="admin-field"><span>یادداشت</span><input maxLength={500} value={snapshotDrafts[offer.id]?.notes ?? ''} onChange={(event) => setSnapshotDrafts((current) => ({ ...current, [offer.id]: { quantity: current[offer.id]?.quantity ?? '', source: current[offer.id]?.source ?? '', notes: event.target.value, reportedAt: current[offer.id]?.reportedAt ?? '' } }))} /></label><label className="admin-field"><span>زمان گزارش منبع (اختیاری)</span><input type="datetime-local" value={snapshotDrafts[offer.id]?.reportedAt ?? ''} onChange={(event) => setSnapshotDrafts((current) => ({ ...current, [offer.id]: { quantity: current[offer.id]?.quantity ?? '', source: current[offer.id]?.source ?? '', notes: current[offer.id]?.notes ?? '', reportedAt: event.target.value } }))} /></label><button className="button button-outline" disabled={busy === `snapshot-${offer.id}`}>ثبت گزارش تأییدنشده</button></form> : null}
            </article>)}</div> : <div className="admin-empty"><strong>پیشنهادی ثبت نشده است.</strong><span>برای هر پیشنهاد، variant دقیق کاتالوگ را انتخاب کنید.</span></div>}
            {canWrite && selected.status === 'ACTIVE' ? <form className="admin-domain-form admin-offer-create" onSubmit={submitOffer}>
              <h3>افزودن پیشنهاد تازه</h3><label className="admin-field"><span>پیکربندی منتشرشده *</span><select required value={offerForm.variantId} onChange={(event) => setOfferForm({ ...offerForm, variantId: event.target.value })}><option value="">انتخاب محصول / variant</option>{variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.product.title} · {variant.label} · {variant.sku}</option>)}</select></label><label className="admin-field"><span>کد تأمین‌کننده</span><input maxLength={120} value={offerForm.supplierSku} onChange={(event) => setOfferForm({ ...offerForm, supplierSku: event.target.value })} /></label><label className="admin-field"><span>هزینهٔ خرید اولیه (اختیاری)</span><input inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,8})?" value={offerForm.purchaseAmount} onChange={(event) => setOfferForm({ ...offerForm, purchaseAmount: event.target.value })} /></label><label className="admin-field"><span>ارز خرید</span><input pattern="[A-Z]{3}" maxLength={3} value={offerForm.purchaseCurrencyCode} onChange={(event) => setOfferForm({ ...offerForm, purchaseCurrencyCode: event.target.value.toUpperCase() })} /></label>{offerForm.purchaseAmount ? <label className="admin-field"><span>دلیل ثبت هزینه *</span><input required minLength={3} value={offerForm.reason} onChange={(event) => setOfferForm({ ...offerForm, reason: event.target.value })} /></label> : null}<label className="admin-check"><input type="checkbox" checked={offerForm.customerOrderable} onChange={(event) => setOfferForm({ ...offerForm, customerOrderable: event.target.checked })} /><span>پرچم «قابل سفارش» (به‌تنهایی موجودی یا سفارش‌پذیری عمومی ایجاد نمی‌کند)</span></label><button className="button button-primary" disabled={busy === 'offer' || !variants.length}>{busy === 'offer' ? 'در حال ثبت…' : 'افزودن پیشنهاد'}</button>
            </form> : null}
          </section>
        </>}
      </section>
    </div>
  </div>;
}
