'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { buildInventoryMovementPayload, type InventoryMovementDraft } from '@/lib/admin-inventory';

interface AdminUser { role: string; permissions: string[] }
type Availability = 'READY_TO_SHIP' | 'ORDERABLE' | 'OUT_OF_STOCK' | 'STALE' | 'UNKNOWN';
interface Balance { id: string; onHand: number; reserved: number; quarantined: number; damaged: number; safetyStock: number; version: number; updatedAt: string }
interface InventoryItem { id: string; sku: string; label: string; isActive: boolean; product: { title: string; modelName: string }; balance: Balance | null; sellableQuantity: number | null; tracked: boolean; availability: Availability }
interface Snapshot { id: string; quantity: number | null; source: string; reportedAt: string | null; receivedAt: string; verificationStatus: string; verifiedAt: string | null; reviewerId: string | null; notes: string | null; freshness: string }
interface SupplierOffer { id: string; supplierId: string; variantId: string; supplierSku: string | null; customerOrderable: boolean; supplier: { name: string; status: string }; stockSnapshots: Snapshot[] }
interface LedgerEntry { id: string; eventType: string; onHandBefore: number; onHandAfter: number; reservedBefore: number; reservedAfter: number; quarantinedBefore: number; quarantinedAfter: number; damagedBefore: number; damagedAfter: number; safetyStockBefore: number; safetyStockAfter: number; reason: string; reference: string | null; createdAt: string }
interface Discrepancy { id: string; variantId: string; expectedCount: number | null; observedCount: number; source: string; status: string; notes: string | null; createdAt: string; resolvedAt: string | null; variant?: { sku: string; product: { title: string } } }
interface InventoryDetail { variant: InventoryItem & { product: { title: string; modelName: string; slug: string } }; balance: Balance | null; sellableQuantity: number | null; tracked: boolean; availability: Availability; suppliers: SupplierOffer[]; discrepancies: Discrepancy[]; ledger: { items: LedgerEntry[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } } }
interface InventoryPolicy { supplierSnapshotTtlMinutes: number | null; supplierStockOrderable: boolean; updatedAt: string | null }
interface AlertRule { id: string | null; key: string; threshold: number; isActive: boolean; updatedAt: string | null }
interface Alert { key: string; variantId?: string; sku?: string; productTitle?: string; supplierName?: string; quantity?: number; ageMinutes?: number; discrepancyId?: string; message: string }
interface PageResult<T> { items: T[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } }
interface ApiError { error?: { message?: string | string[] } }

function csrfToken() { const prefix = 'store_admin_csrf='; const cookie = document.cookie.split('; ').find((entry) => entry.startsWith(prefix)); return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : ''; }
function errorText(value: ApiError | null) { const text = value?.error?.message; return Array.isArray(text) ? text.join(' ') : text || 'درخواست انجام نشد.'; }
async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const headers: Record<string, string> = { accept: 'application/json' };
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (method !== 'GET') headers['x-csrf-token'] = csrfToken();
  const response = await fetch(path, { method, credentials: 'same-origin', cache: 'no-store', headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  let payload: T & ApiError; try { payload = await response.json() as T & ApiError; } catch { payload = {} as T & ApiError; }
  if (!response.ok) throw new Error(errorText(payload));
  return payload;
}
function statusName(value: string) { return ({ READY_TO_SHIP: 'آمادهٔ ارسال', ORDERABLE: 'قابل سفارش با سیاست فعال', OUT_OF_STOCK: 'ناموجود تأییدشده', STALE: 'گزارش کهنه', UNKNOWN: 'نامعلوم', FRESH: 'تازه', VERIFIED: 'تأییدشده', UNVERIFIED: 'تأییدنشده', REJECTED: 'ردشده', TTL_UNCONFIGURED: 'مهلت تازگی تنظیم نشده', OPEN: 'باز', REVIEWED: 'بازبینی‌شده', RESOLVED: 'مختومه' } as Record<string, string>)[value] ?? value; }
function localDate(value: string | null | undefined) { return value ? new Date(value).toLocaleString('fa-IR') : 'ثبت نشده'; }
const ruleNames: Record<string, string> = { LOW_SELLABLE_STOCK: 'کمبود موجودی قابل فروش', STALE_SUPPLIER_SNAPSHOT: 'کهنه‌شدن گزارش تأمین‌کننده', OPEN_DISCREPANCY: 'مغایرت‌های باز', NO_ACTIVE_SUPPLIER: 'نبود پیشنهاد تأمین‌کنندهٔ فعال' };

export function AdminInventoryPanel() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const selectedIdRef = useRef('');
  const listRequestRef = useRef(0);
  const detailRequestRef = useRef(0);
  const [detail, setDetail] = useState<InventoryDetail | null>(null);
  const [query, setQuery] = useState(''); const [draftQuery, setDraftQuery] = useState('');
  const [tracked, setTracked] = useState(''); const [page, setPage] = useState(1); const [pagination, setPagination] = useState<PageResult<InventoryItem>['pagination'] | null>(null);
  const [policy, setPolicy] = useState<InventoryPolicy | null>(null); const [ttlDraft, setTtlDraft] = useState('');
  const [rules, setRules] = useState<AlertRule[]>([]); const [alerts, setAlerts] = useState<Alert[]>([]); const [discrepancies, setDiscrepancies] = useState<Discrepancy[]>([]);
  const [loading, setLoading] = useState(true); const [detailLoading, setDetailLoading] = useState(false); const [busy, setBusy] = useState('');
  const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const [movement, setMovement] = useState<InventoryMovementDraft>({ eventType: 'RECEIPT', amount: '', condition: 'quarantined', reason: '', reference: '', supplierOfferId: '', releaseReserved: false });
  const [discrepancyDraft, setDiscrepancyDraft] = useState({ expectedCount: '', observedCount: '', source: '', notes: '' });
  const [resolveNotes, setResolveNotes] = useState('');
  const [ruleDrafts, setRuleDrafts] = useState<Record<string, { threshold: string; isActive: boolean }>>({});
  const [showAlertSettings, setShowAlertSettings] = useState(false);
  const [showDiscrepancies, setShowDiscrepancies] = useState(false);

  const canRead = Boolean(user?.permissions.includes('inventory:read'));
  const canWrite = Boolean(user?.permissions.includes('inventory:write'));

  const selectVariant = useCallback((variantId: string) => {
    if (selectedIdRef.current === variantId) {
      if (!variantId) {
        detailRequestRef.current += 1;
        setDetail(null);
        setDetailLoading(false);
      }
      return;
    }
    selectedIdRef.current = variantId;
    detailRequestRef.current += 1;
    setSelectedId(variantId);
    setDetail(null);
    setDetailLoading(false);
  }, []);

  const loadList = useCallback(async () => {
    const requestId = ++listRequestRef.current;
    setLoading(true); setError('');
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: '25', sort: 'title' });
      if (query) params.set('q', query); if (tracked) params.set('tracked', tracked);
      const result = await api<PageResult<InventoryItem>>(`/api/v1/admin/inventory?${params}`);
      if (requestId !== listRequestRef.current) return;
      setItems(result.items); setPagination(result.pagination);
      if (!result.items.some((item) => item.id === selectedIdRef.current)) selectVariant(result.items[0]?.id ?? '');
    } catch (caught) {
      if (requestId !== listRequestRef.current) return;
      selectVariant('');
      setItems([]); setPagination(null);
      setError(caught instanceof Error ? caught.message : 'فهرست موجودی دریافت نشد.');
    } finally {
      if (requestId === listRequestRef.current) setLoading(false);
    }
  }, [page, query, tracked, selectVariant]);

  const loadDetail = useCallback(async (variantId: string) => {
    if (variantId && variantId !== selectedIdRef.current) return;
    const requestId = ++detailRequestRef.current;
    if (!variantId) { setDetail(null); setDetailLoading(false); return; }
    setDetailLoading(true); setError('');
    try {
      const result = await api<InventoryDetail>(`/api/v1/admin/inventory/${variantId}?pageSize=30`);
      if (requestId === detailRequestRef.current && selectedIdRef.current === variantId) setDetail(result);
    } catch (caught) {
      if (requestId !== detailRequestRef.current || selectedIdRef.current !== variantId) return;
      setDetail(null);
      setError(caught instanceof Error ? caught.message : 'جزئیات موجودی دریافت نشد.');
    } finally {
      if (requestId === detailRequestRef.current) setDetailLoading(false);
    }
  }, []);

  async function reviewSupplierSnapshot(offer: SupplierOffer, snapshot: Snapshot, status: 'VERIFIED' | 'REJECTED') {
    if (!canWrite || snapshot.verificationStatus !== 'UNVERIFIED') return;
    setBusy(`snapshot-review-${snapshot.id}`); setError(''); setNotice('');
    try {
      await api(`/api/v1/admin/suppliers/${offer.supplierId}/offers/${offer.id}/snapshots/${snapshot.id}/review`, 'POST', { status });
      setNotice(status === 'VERIFIED' ? 'گزارش با بازبین ثبت شد؛ تازگی همچنان جداگانه محاسبه می‌شود.' : 'گزارش تأمین‌کننده رد شد و در تاریخچه باقی ماند.');
      await Promise.all([loadDetail(selectedId), loadOperations()]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'بازبینی گزارش تأمین‌کننده انجام نشد.');
    } finally { setBusy(''); }
  }

  const loadOperations = useCallback(async () => {
    try {
      const [policyResult, ruleResult, alertResult, discrepancyResult] = await Promise.all([
        api<InventoryPolicy>('/api/v1/admin/inventory/policy'),
        api<{ items: AlertRule[] }>('/api/v1/admin/inventory/alert-rules'),
        api<PageResult<Alert>>('/api/v1/admin/inventory/alerts?pageSize=100'),
        api<PageResult<Discrepancy>>('/api/v1/admin/inventory/discrepancies?status=OPEN&pageSize=50'),
      ]);
      setPolicy(policyResult); setTtlDraft(policyResult.supplierSnapshotTtlMinutes?.toString() ?? '');
      setRules(ruleResult.items); setAlerts(alertResult.items); setDiscrepancies(discrepancyResult.items);
      setRuleDrafts(Object.fromEntries(ruleResult.items.map((rule) => [rule.key, { threshold: String(rule.threshold), isActive: rule.isActive }])));
    } catch (caught) {
      setPolicy(null); setTtlDraft(''); setRules([]); setAlerts([]); setDiscrepancies([]); setRuleDrafts({});
      setError(caught instanceof Error ? caught.message : 'تنظیمات یا هشدارها دریافت نشد.');
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function initialize() {
      try {
        const me = await api<{ user: AdminUser }>('/api/v1/admin/auth/me');
        if (cancelled) return; setUser(me.user);
        if (me.user.permissions.includes('inventory:read')) await loadOperations();
      } catch (caught) { if (!cancelled) setError(caught instanceof Error ? caught.message : 'نشست مدیر در دسترس نیست.'); }
      finally { if (!cancelled) setLoading(false); }
    }
    void initialize(); return () => { cancelled = true; };
  }, [loadOperations]);
  useEffect(() => { if (canRead) void loadList(); }, [canRead, loadList]);
  useEffect(() => { if (canRead && selectedId) void loadDetail(selectedId); }, [canRead, selectedId, loadDetail]);

  function submitSearch(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setQuery(draftQuery.trim()); setPage(1); }

  async function postMovement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!detail) return;
    let body: Record<string, unknown>;
    try { body = buildInventoryMovementPayload(movement); }
    catch (caught) { setError(caught instanceof Error ? caught.message : 'مقدار رویداد نامعتبر است.'); return; }
    setBusy('movement'); setError(''); setNotice('');
    try {
      await api(`/api/v1/admin/inventory/${detail.variant.id}/movements`, 'POST', body);
      setMovement({ ...movement, amount: '' }); setNotice('رویداد فیزیکی در ledger ثبت شد؛ موجودی قابل‌فروش دوباره محاسبه شد.');
      await Promise.all([loadDetail(detail.variant.id), loadList(), loadOperations()]);
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'ثبت تغییر موجودی انجام نشد.'); }
    finally { setBusy(''); }
  }

  async function createDiscrepancy(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!detail) return;
    setBusy('discrepancy'); setError('');
    try {
      await api(`/api/v1/admin/inventory/${detail.variant.id}/discrepancies`, 'POST', {
        expectedCount: discrepancyDraft.expectedCount === '' ? null : Number(discrepancyDraft.expectedCount),
        observedCount: Number(discrepancyDraft.observedCount), source: discrepancyDraft.source, notes: discrepancyDraft.notes || undefined,
      });
      setDiscrepancyDraft({ expectedCount: '', observedCount: '', source: '', notes: '' }); setNotice('مغایرت ثبت شد؛ شمارش مشاهده‌شده بدون رویداد اصلاح موجودی، موجودی فیزیکی را تغییر نمی‌دهد.');
      await Promise.all([loadDetail(detail.variant.id), loadOperations()]);
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'ثبت مغایرت انجام نشد.'); }
    finally { setBusy(''); }
  }

  async function resolveDiscrepancy(item: Discrepancy) {
    if (!resolveNotes.trim()) { setError('برای بستن مغایرت، یادداشت رفع لازم است.'); return; }
    setBusy(`resolve-${item.id}`); setError('');
    try {
      await api(`/api/v1/admin/inventory/discrepancies/${item.id}/resolve`, 'POST', { notes: resolveNotes });
      setResolveNotes(''); setNotice('مغایرت با یادداشت و بازبین ثبت‌شده بسته شد؛ موجودی فیزیکی تغییر نکرد.'); await Promise.all([loadOperations(), selectedId ? loadDetail(selectedId) : Promise.resolve()]);
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'بستن مغایرت انجام نشد.'); }
    finally { setBusy(''); }
  }

  async function savePolicy(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ttl = ttlDraft.trim() === '' ? null : Number(ttlDraft);
    if (ttl !== null && (!Number.isSafeInteger(ttl) || ttl < 1 || ttl > 10080)) { setError('مهلت تازگی باید بین ۱ تا ۱۰۰۸۰ دقیقه باشد.'); return; }
    setBusy('policy'); setError('');
    try {
      const updated = await api<InventoryPolicy>('/api/v1/admin/inventory/policy', 'PATCH', { supplierSnapshotTtlMinutes: ttl, supplierStockOrderable: policy?.supplierStockOrderable ?? false });
      setPolicy(updated); setTtlDraft(updated.supplierSnapshotTtlMinutes?.toString() ?? ''); setNotice('سیاست تازگی ذخیره شد. تا زمان تنظیم TTL، گزارش تأمین‌کننده برای تصمیم قطعی قابل استفاده نیست.'); await Promise.all([loadOperations(), selectedId ? loadDetail(selectedId) : Promise.resolve()]);
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'ذخیرهٔ سیاست انجام نشد.'); }
    finally { setBusy(''); }
  }

  async function toggleOrderable() {
    if (!policy) return;
    const next = !policy.supplierStockOrderable;
    if (next && !window.confirm('این سیاست فقط پس از تأیید مالک قابل فعال‌سازی است. گزارش تأمین‌کننده همچنان نیازمند تازگی و بازبینی است. فعال شود؟')) return;
    setBusy('policy-orderable'); setError('');
    try {
      const updated = await api<InventoryPolicy>('/api/v1/admin/inventory/policy', 'PATCH', { supplierStockOrderable: next }); setPolicy(updated);
      setNotice(next ? 'سیاست سفارش از تأمین‌کننده فعال شد؛ تنها offerهای مجاز با گزارش تازه و تأییدشده در دسترس قرار می‌گیرند.' : 'سیاست سفارش از تأمین‌کننده خاموش شد.'); await loadList();
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'به‌روزرسانی سیاست انجام نشد.'); }
    finally { setBusy(''); }
  }

  async function saveRule(event: FormEvent<HTMLFormElement>, rule: AlertRule) {
    event.preventDefault(); const draft = ruleDrafts[rule.key]; if (!draft) return;
    const threshold = Number(draft.threshold);
    if (!Number.isSafeInteger(threshold) || threshold < 0) { setError('آستانه باید عدد صحیح غیرمنفی باشد.'); return; }
    setBusy(`rule-${rule.key}`); setError('');
    try { await api(`/api/v1/admin/inventory/alert-rules/${rule.key}`, 'PATCH', { threshold, isActive: draft.isActive }); setNotice('آستانهٔ هشدار محلی به‌روز شد؛ اعلان بیرونی ارسال نمی‌شود.'); await loadOperations(); }
    catch (caught) { setError(caught instanceof Error ? caught.message : 'ذخیرهٔ آستانه انجام نشد.'); }
    finally { setBusy(''); }
  }

  if (loading && !user) return <div className="shell page-shell"><div className="admin-state" role="status">در حال دریافت وضعیت نشست مدیر…</div></div>;
  if (!user) return <div className="shell page-shell"><div className="admin-state admin-error" role="alert">{error || 'برای مشاهدهٔ این بخش وارد شوید.'}<Link className="button button-outline" href="/admin/login">ورود مدیر</Link></div></div>;
  if (!canRead) return <div className="shell page-shell"><div className="admin-state admin-error" role="alert">این نقش اجازهٔ مشاهدهٔ موجودی را ندارد.<Link href="/admin">بازگشت به مدیریت</Link></div></div>;

  return <div className="shell page-shell admin-domain-page">
    <nav className="admin-domain-nav" aria-label="بخش‌های مدیریت"><Link href="/admin">نمای کلی</Link><Link href="/admin/operations/orders">سفارش‌ها</Link><Link href="/admin/operations/customers">مشتریان</Link><Link href="/admin/catalog">کاتالوگ</Link><Link href="/admin/suppliers">تأمین‌کنندگان</Link><Link href="/admin/inventory" aria-current="page">موجودی</Link><Link href="/admin/commerce">پرداخت و ارسال</Link></nav>
    <header className="page-heading admin-domain-heading"><div><span className="eyebrow">موجودی فروشگاه · ledger و کنترل تازگی</span><h1>موجودی و مغایرت</h1><p>موجودی فیزیکی، رزرو، قرنطینه، آسیب‌دیده و گزارش تأمین‌کننده جدا نگهداری می‌شوند؛ اعداد ثبت‌نشده نامعلوم‌اند.</p></div><span className="sample-count">بدون دادهٔ ساختگی موجودی</span></header>
    {error ? <div className="admin-alert admin-alert-error" role="alert">{error}</div> : null}
    {notice ? <div className="admin-alert admin-alert-success" role="status">{notice}</div> : null}
    <section className="admin-inventory-overview">
      <article><span>مهلت تازگی گزارش</span><strong>{policy?.supplierSnapshotTtlMinutes ? `${policy.supplierSnapshotTtlMinutes} دقیقه` : 'تنظیم نشده'}</strong><small>تا تنظیم، دادهٔ تأمین‌کننده نامعلوم می‌ماند.</small></article>
      <article><span>سفارش از تأمین‌کننده</span><strong>{policy?.supplierStockOrderable ? 'سیاست فعال' : 'خاموش'}</strong><small>نیازمند تأیید سیاست و snapshot تازه/تأییدشده.</small></article>
      <article><span>هشدارهای مدیریتی</span><strong>{alerts.length}</strong><small>محلی؛ بدون SMS، ایمیل یا پیام‌رسان.</small></article>
      <article><span>مغایرت باز</span><strong>{discrepancies.length}</strong><small>ثبت مغایرت به‌تنهایی stock را تغییر نمی‌دهد.</small></article>
    </section>
    <div className="admin-action-row admin-toolbar"><button className="button button-outline" onClick={() => setShowAlertSettings((value) => !value)} aria-expanded={showAlertSettings}>تنظیم آستانه‌های هشدار</button><button className="button button-outline" onClick={() => { setShowDiscrepancies((value) => !value); void loadOperations(); }} aria-expanded={showDiscrepancies}>فهرست مغایرت‌های باز</button></div>
    {showAlertSettings ? <section className="admin-domain-card"><div className="admin-card-heading"><div><span className="eyebrow">پیکربندی مدیر</span><h2>تازگی و آستانه‌های هشدار</h2></div></div><form className="admin-policy-form" onSubmit={savePolicy}><label className="admin-field"><span>TTL snapshot تأمین‌کننده (دقیقه؛ خالی = نامعلوم)</span><input type="number" min="1" max="10080" step="1" value={ttlDraft} onChange={(event) => setTtlDraft(event.target.value)} placeholder="تنظیم نشده" /></label><button className="button button-primary" disabled={!canWrite || busy === 'policy'}>ذخیرهٔ TTL</button><button type="button" className="button button-outline" disabled={!canWrite || busy === 'policy-orderable'} onClick={() => void toggleOrderable()}>{policy?.supplierStockOrderable ? 'خاموش‌کردن سفارش‌پذیری تأمین‌کننده' : 'فعال‌سازی سفارش‌پذیری تأمین‌کننده'}</button></form><p className="admin-muted">مقادیر پیش‌فرض غیرفعال‌اند و سیاست فروش از تأمین‌کننده را مالک باید جداگانه تصویب کند. ثبت گزارش یا مقدار تأمین‌کننده به‌هیچ‌وجه رسید موجودی فروشگاه نیست.</p><div className="admin-rule-grid">{rules.map((rule) => <form className="admin-rule-card" key={rule.key} onSubmit={(event) => void saveRule(event, rule)}><strong>{ruleNames[rule.key] ?? rule.key}</strong><label className="admin-field"><span>{rule.key === 'STALE_SUPPLIER_SNAPSHOT' ? 'دقایق مهلت افزودهٔ هشدار (علاوه بر TTL)' : 'آستانه'}</span><input type="number" min="0" step="1" value={ruleDrafts[rule.key]?.threshold ?? 0} onChange={(event) => setRuleDrafts((current) => ({ ...current, [rule.key]: { threshold: event.target.value, isActive: current[rule.key]?.isActive ?? false } }))} /></label><label className="admin-check"><input type="checkbox" checked={ruleDrafts[rule.key]?.isActive ?? false} onChange={(event) => setRuleDrafts((current) => ({ ...current, [rule.key]: { threshold: current[rule.key]?.threshold ?? '0', isActive: event.target.checked } }))} /><span>فعال</span></label><button className="button button-outline" disabled={!canWrite || busy === `rule-${rule.key}`}>ذخیره</button></form>)}</div></section> : null}
    {showDiscrepancies ? <section className="admin-domain-card"><div className="admin-card-heading"><div><span className="eyebrow">پیگیری</span><h2>مغایرت‌های باز</h2></div><span className="admin-count">{discrepancies.length}</span></div>{discrepancies.length ? <div className="admin-discrepancy-list">{discrepancies.map((item) => <article key={item.id}><div><strong>{item.variant?.product.title ?? 'پیکربندی'} · <bdi>{item.variant?.sku}</bdi></strong><span>انتظار: {item.expectedCount ?? 'نامعلوم'} · مشاهده: {item.observedCount} · منبع: {item.source}</span><small>{item.notes ?? 'یادداشت ندارد'}</small></div>{canWrite ? <form onSubmit={(event) => { event.preventDefault(); void resolveDiscrepancy(item); }}><label className="sr-only" htmlFor={`resolve-${item.id}`}>یادداشت رفع مغایرت</label><input id={`resolve-${item.id}`} minLength={3} required placeholder="یادداشت رفع" value={resolveNotes} onChange={(event) => setResolveNotes(event.target.value)} /><button className="button button-outline" disabled={busy === `resolve-${item.id}`}>بستن مغایرت</button></form> : null}</article>)}</div> : <div className="admin-empty">مغایرت بازی ثبت نشده است.</div>}</section> : null}
    <section className="admin-domain-card"><div className="admin-card-heading"><div><span className="eyebrow">هشدارها</span><h2>نمای مدیریتی</h2></div><span className="admin-count">{alerts.length}</span></div>{alerts.length ? <div className="admin-alert-list">{alerts.map((item, index) => <article key={`${item.key}-${item.variantId}-${item.discrepancyId}-${index}`}><span className="status-pill status-warning">{ruleNames[item.key] ?? item.key}</span><div><strong>{item.productTitle ?? 'مورد موجودی'} {item.sku ? <bdi>· {item.sku}</bdi> : null}</strong><p>{item.message}</p>{item.supplierName ? <small>تأمین‌کننده: {item.supplierName} · مقدار گزارش‌شده: {item.quantity ?? 'نامعلوم'} · {item.ageMinutes ?? '—'} دقیقه قبل</small> : null}</div></article>)}</div> : <div className="admin-empty"><strong>هشداری برای قواعد فعال ثبت نشده است.</strong><span>آستانه‌ها تا تأیید مدیر غیرفعال می‌مانند.</span></div>}</section>

    <div className="admin-domain-grid inventory-domain-grid">
      <aside className="admin-domain-card"><div className="admin-card-heading"><div><span className="eyebrow">فهرست variantها</span><h2>پیکربندی‌ها</h2></div><span className="admin-count">{pagination?.total ?? 0}</span></div><form className="admin-inline-search" onSubmit={submitSearch}><label className="sr-only" htmlFor="inventory-search">جست‌وجوی کاتالوگ</label><input id="inventory-search" value={draftQuery} onChange={(event) => setDraftQuery(event.target.value)} placeholder="عنوان، مدل یا SKU" /><button className="button button-outline">جست‌وجو</button></form><label className="admin-field"><span>ردیابی فیزیکی</span><select value={tracked} onChange={(event) => { setTracked(event.target.value); setPage(1); }}><option value="">همه</option><option value="true">balance ثبت‌شده</option><option value="false">هنوز ردیابی‌نشده</option></select></label>{loading ? <p role="status">در حال بارگذاری فهرست…</p> : items.length ? <div className="admin-list">{items.map((item) => <button key={item.id} className={`admin-list-item ${selectedId === item.id ? 'is-selected' : ''}`} onClick={() => selectVariant(item.id)}><span><strong>{item.product.title}</strong><small>{item.label} · <bdi>{item.sku}</bdi></small><small>{item.tracked ? `فیزیکی ${item.balance?.onHand} · قابل فروش ${item.sellableQuantity}` : 'موجودی فیزیکی ثبت نشده'}</small></span><span className={`availability-pill availability-${item.availability.toLowerCase()}`}>{statusName(item.availability)}</span></button>)}</div> : <div className="admin-empty">پیکربندی فعالی برای این فیلتر پیدا نشد.</div>}{pagination && pagination.totalPages > 1 ? <div className="admin-pagination"><button disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>قبلی</button><span>{page} / {pagination.totalPages}</span><button disabled={page >= pagination.totalPages} onClick={() => setPage((value) => value + 1)}>بعدی</button></div> : null}</aside>

      <section className="admin-domain-main" aria-live="polite">{detailLoading ? <div className="admin-state" role="status">در حال دریافت ledger و snapshotها…</div> : !detail ? <div className="admin-empty-large">یک variant انتخاب کنید.</div> : <>
        <section className="admin-domain-card"><div className="admin-card-heading"><div><span className="eyebrow">{detail.variant.product.modelName}</span><h2>{detail.variant.product.title}</h2><p>{detail.variant.label} · <bdi>{detail.variant.sku}</bdi></p></div><span className={`availability-pill availability-${detail.availability.toLowerCase()}`}>{statusName(detail.availability)}</span></div>
          <div className="admin-stock-grid">{[
            ['موجودی فیزیکی', detail.balance?.onHand ?? null], ['رزروشده', detail.balance?.reserved ?? null], ['قرنطینه', detail.balance?.quarantined ?? null], ['آسیب‌دیده', detail.balance?.damaged ?? null], ['حداقل احتیاطی', detail.balance?.safetyStock ?? null], ['قابل فروش', detail.sellableQuantity],
          ].map(([label, value]) => <article key={String(label)}><span>{label}</span><strong>{value === null ? 'نامعلوم' : value}</strong></article>)}</div>
          {!detail.tracked ? <div className="admin-stale-note"><strong>وضعیت نامعلوم</strong><span>برای این پیکربندی هنوز balance فیزیکی ثبت نشده است؛ عدد صفر یا stock ساختگی نمایش داده نمی‌شود.</span></div> : null}
          {detail.suppliers.length ? <div className="admin-supplier-stock"><h3>گزارش‌های تأمین‌کننده · جدا از موجودی فروشگاه</h3>{detail.suppliers.map((offer) => <div className="admin-supplier-stock-offer" key={offer.id}>{offer.stockSnapshots.length ? offer.stockSnapshots.map((snapshot) => <article key={snapshot.id}><div><strong>{offer.supplier.name}</strong><span>گزارش {snapshot.quantity ?? 'نامعلوم'} · {statusName(snapshot.freshness)} · {snapshot.source} · {localDate(snapshot.reportedAt ?? snapshot.receivedAt)}</span>{snapshot.reviewerId ? <small>بازبین ثبت‌شده · {localDate(snapshot.verifiedAt)}</small> : null}</div><span className={`availability-pill availability-${snapshot.freshness.toLowerCase()}`}>{statusName(snapshot.freshness)}</span>{canWrite && snapshot.verificationStatus === 'UNVERIFIED' ? <div className="admin-action-row"><button className="button button-outline" disabled={Boolean(busy)} onClick={() => void reviewSupplierSnapshot(offer, snapshot, 'VERIFIED')}>تأیید گزارش</button><button className="button button-danger" disabled={Boolean(busy)} onClick={() => void reviewSupplierSnapshot(offer, snapshot, 'REJECTED')}>رد گزارش</button></div> : null}</article>) : <article><div><strong>{offer.supplier.name}</strong><span>گزارشی ثبت نشده؛ نامعلوم</span></div><span className="availability-pill availability-unknown">نامعلوم</span></article>}</div>)}</div> : <p className="admin-muted">پیشنهاد تأمین‌کنندهٔ فعال یا snapshot ثبت‌شده‌ای وجود ندارد.</p>}
        </section>

        {canWrite ? <section className="admin-domain-card"><div className="admin-card-heading"><div><span className="eyebrow">ثبت با reason/reference اجباری</span><h2>رویداد فیزیکی موجودی</h2></div></div><p className="admin-muted">فقط رسید پذیرفته‌شده، تعدیل یا خروج فیزیکی ledger را تغییر می‌دهد. گزارش تأمین‌کننده اینجا خودکار وارد نمی‌شود.</p><form className="admin-domain-form admin-movement-form" onSubmit={postMovement}><label className="admin-field"><span>نوع رویداد</span><select value={movement.eventType} onChange={(event) => setMovement({ ...movement, eventType: event.target.value as InventoryMovementDraft['eventType'], amount: '', supplierOfferId: '' })}><option value="RECEIPT">رسید فیزیکی پذیرفته‌شده</option><option value="ADJUSTMENT">تعدیل شمارش فیزیکی</option><option value="RESERVE">رزرو داخلی</option><option value="RELEASE">آزادسازی رزرو</option><option value="DISPATCH">خروج فیزیکی</option><option value="CONDITION_CHANGE">تغییر وضعیت کالا</option><option value="SAFETY_STOCK">تغییر حد احتیاطی</option></select></label>{movement.eventType === 'CONDITION_CHANGE' ? <label className="admin-field"><span>وضعیت</span><select value={movement.condition} onChange={(event) => setMovement({ ...movement, condition: event.target.value as InventoryMovementDraft['condition'] })}><option value="quarantined">قرنطینه</option><option value="damaged">آسیب‌دیده</option></select></label> : null}<label className="admin-field"><span>تعداد {['ADJUSTMENT', 'CONDITION_CHANGE', 'SAFETY_STOCK'].includes(movement.eventType) ? '(علامت‌دار)' : '(قدر مطلق)'} *</span><input required type="number" step="1" value={movement.amount} onChange={(event) => setMovement({ ...movement, amount: event.target.value })} placeholder="عدد صحیح" /></label>{movement.eventType === 'RECEIPT' && detail.suppliers.length ? <label className="admin-field"><span>مرجع پیشنهاد خرید (اختیاری)</span><select value={movement.supplierOfferId} onChange={(event) => setMovement({ ...movement, supplierOfferId: event.target.value })}><option value="">ثبت رسید دستی</option>{detail.suppliers.map((offer) => <option key={offer.id} value={offer.id}>{offer.supplier.name} · {offer.supplierSku ?? offer.id.slice(0, 8)}</option>)}</select></label> : null}{movement.eventType === 'DISPATCH' ? <label className="admin-check"><input type="checkbox" checked={movement.releaseReserved} onChange={(event) => setMovement({ ...movement, releaseReserved: event.target.checked })} /><span>هم‌زمان همین تعداد از رزرو کسر شود</span></label> : null}<label className="admin-field"><span>دلیل *</span><input required minLength={3} maxLength={240} value={movement.reason} onChange={(event) => setMovement({ ...movement, reason: event.target.value })} /></label><label className="admin-field"><span>مرجع عملیات / سند *</span><input required minLength={2} maxLength={160} value={movement.reference} onChange={(event) => setMovement({ ...movement, reference: event.target.value })} placeholder="شناسهٔ شمارش / رسید / سند»" /></label><button className="button button-primary" disabled={busy === 'movement'}>{busy === 'movement' ? 'در حال ثبت امن…' : 'ثبت رویداد ledger'}</button></form></section> : null}

        {canWrite ? <section className="admin-domain-card"><div className="admin-card-heading"><div><span className="eyebrow">مغایرت مستقل</span><h2>ثبت شمارش ناسازگار</h2></div></div><form className="admin-domain-form admin-form-grid" onSubmit={createDiscrepancy}><label className="admin-field"><span>تعداد مورد انتظار (اختیاری)</span><input type="number" min="0" step="1" value={discrepancyDraft.expectedCount} onChange={(event) => setDiscrepancyDraft({ ...discrepancyDraft, expectedCount: event.target.value })} /></label><label className="admin-field"><span>تعداد مشاهده‌شده *</span><input required type="number" min="0" step="1" value={discrepancyDraft.observedCount} onChange={(event) => setDiscrepancyDraft({ ...discrepancyDraft, observedCount: event.target.value })} /></label><label className="admin-field"><span>منبع شمارش *</span><input required minLength={2} value={discrepancyDraft.source} onChange={(event) => setDiscrepancyDraft({ ...discrepancyDraft, source: event.target.value })} /></label><label className="admin-field"><span>یادداشت</span><input value={discrepancyDraft.notes} onChange={(event) => setDiscrepancyDraft({ ...discrepancyDraft, notes: event.target.value })} /></label><button className="button button-outline" disabled={busy === 'discrepancy'}>ثبت مغایرت؛ بدون تعدیل موجودی</button></form></section> : null}

        <section className="admin-domain-card"><div className="admin-card-heading"><div><span className="eyebrow">تاریخچهٔ تغییرات</span><h2>Ledger فیزیکی</h2></div><span className="admin-count">{detail.ledger.pagination.total}</span></div>{detail.ledger.items.length ? <div className="admin-history-table" role="region" aria-label="تاریخچهٔ دفتر موجودی فیزیکی" tabIndex={0}><table><thead><tr><th>زمان / رویداد</th><th>فیزیکی</th><th>رزرو</th><th>قرنطینه / آسیب</th><th>دلیل / مرجع</th></tr></thead><tbody>{detail.ledger.items.map((entry) => <tr key={entry.id}><td>{localDate(entry.createdAt)}<small>{entry.eventType}</small></td><td>{entry.onHandBefore} ← {entry.onHandAfter}</td><td>{entry.reservedBefore} ← {entry.reservedAfter}</td><td>{entry.quarantinedBefore}/{entry.damagedBefore} ← {entry.quarantinedAfter}/{entry.damagedAfter}</td><td>{entry.reason}<small><bdi>{entry.reference ?? 'بدون مرجع'}</bdi></small></td></tr>)}</tbody></table></div> : <div className="admin-empty">برای این variant رویداد فیزیکی ثبت نشده است.</div>}</section>
        {detail.discrepancies.length ? <section className="admin-domain-card"><div className="admin-card-heading"><h2>تاریخچهٔ مغایرت</h2></div><div className="admin-discrepancy-list">{detail.discrepancies.map((item) => <article key={item.id}><div><strong>{statusName(item.status)} · {item.source}</strong><span>انتظار: {item.expectedCount ?? 'نامعلوم'} · مشاهده: {item.observedCount}</span><small>{item.notes ?? ''} · {localDate(item.createdAt)}</small></div></article>)}</div></section> : null}
      </>}</section>
    </div>
  </div>;
}
