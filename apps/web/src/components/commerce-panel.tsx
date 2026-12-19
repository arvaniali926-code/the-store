'use client';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { formatInteger } from '@/lib/format';

const csrf = () => decodeURIComponent(document.cookie.split('; ').find((part) => part.startsWith('store_customer_csrf='))?.split('=').slice(1).join('=') ?? '');
async function api(path: string, method = 'GET', body?: unknown) {
  const response = await fetch(`/api/v1/customer/${path}`, { method, credentials: 'same-origin', headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(method !== 'GET' ? { 'x-csrf-token': csrf() } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.message ?? 'درخواست انجام نشد.');
  return result;
}
export function CommercePanel({ orderId, onPaymentSuccess }: { orderId: string; onPaymentSuccess?: () => void }) {
  const [payments, setPayments] = useState<any[]>([]);
  const [shipments, setShipments] = useState<any[]>([]);
  const [cases, setCases] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const paymentKeys = useRef(new Map<string, string>());
  const afterSalesKey = useRef<string | null>(null);
  const load = async () => {
    try {
      const [p, s, c] = await Promise.all([api(`orders/${orderId}/payments`), api(`orders/${orderId}/shipments`), api('after-sales')]);
      setPayments(p); setShipments(s); setCases(c.filter((item: any) => item.orderId === orderId)); setError('');
    } catch (e) { setError((e as Error).message); }
  };
  useEffect(() => { void load(); }, [orderId]);
  const pay = async (outcome: 'SUCCESS' | 'FAILURE' | 'CANCEL') => {
    setBusy(true); setError('');
    const idempotencyKey = paymentKeys.current.get(outcome) ?? crypto.randomUUID(); paymentKeys.current.set(outcome, idempotencyKey);
    try { const result = await api(`orders/${orderId}/payments/simulate`, 'POST', { outcome, idempotencyKey }); paymentKeys.current.delete(outcome); await load(); if (result.status === 'SUCCEEDED') onPaymentSuccess?.(); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const createCase = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError('');
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      await api('after-sales', 'POST', { orderId, type: form.get('type'), reason: form.get('reason'), description: form.get('description'), idempotencyKey: afterSalesKey.current ?? (afterSalesKey.current = crypto.randomUUID()) });
      afterSalesKey.current = null; formElement.reset(); setMessage('درخواست ثبت شد.'); await load();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  return <section className="customer-panel" aria-label="پرداخت، ارسال و خدمات پس از فروش">
    <h2>پرداخت‌ها</h2><p>درگاه بانکی متصل نیست. دکمه‌های زیر فقط نتیجهٔ ساختگی درگاه محلی را شبیه‌سازی می‌کنند و وجه واقعی جابه‌جا نمی‌شود.</p>
    <div className="customer-list">{payments.map((payment) => <article key={payment.id}><strong>{payment.status}</strong> · {payment.amountMinor} {payment.currencyCode}<p>درگاه: {payment.provider} · شناسهٔ شبیه‌سازی: {payment.providerReference}</p>{payment.events?.map((event: any) => <p key={event.id}>{event.eventType} · {event.errorCode ?? ''}</p>)}</article>)}</div>
    {!payments.some((payment) => payment.status === 'SUCCEEDED') && <div className="customer-actions"><button disabled={busy} onClick={() => pay('SUCCESS')}>شبیه‌سازی موفق</button><button disabled={busy} onClick={() => pay('FAILURE')}>شبیه‌سازی ناموفق</button><button disabled={busy} onClick={() => pay('CANCEL')}>شبیه‌سازی لغو</button></div>}
    <h2>ارسال و تحویل</h2>{shipments.length ? shipments.map((shipment) => <article key={shipment.id}>{shipment.status} · {shipment.carrierLabel} · هزینهٔ ثبت‌شده: {formatInteger(shipment.feeMinor)} ریال · رهگیری: {shipment.trackingCode ?? 'ثبت نشده'}{shipment.events?.map((event: any) => <p key={event.id}>{event.toStatus} · {new Date(event.createdAt).toLocaleString('fa-IR')}</p>)}</article>) : <p>اطلاعات ارسال هنوز توسط مدیر ثبت نشده است.</p>}
    <h2>درخواست پشتیبانی، مرجوعی، تعویض یا گارانتی</h2><form className="customer-form" onSubmit={createCase}><label>نوع درخواست<select name="type"><option value="SUPPORT">پشتیبانی</option><option value="RETURN">درخواست مرجوعی</option><option value="EXCHANGE">درخواست تعویض</option><option value="WARRANTY_REVIEW">بررسی گارانتی</option></select></label><label>دلیل<input name="reason" required maxLength={120}/></label><label>توضیحات<textarea name="description" required maxLength={4000}/></label><button disabled={busy}>ثبت درخواست</button></form>{message&&<p role="status">{message}</p>}{cases.map((item) => <article key={item.id}>{item.type} · {item.status} · {item.reason}{item.activities?.map((activity: any) => <p key={activity.id}>{activity.message}</p>)}</article>)}{error&&<p role="alert">{error}</p>}
  </section>;
}
