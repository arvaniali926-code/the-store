# ADR-0005: جداسازی supplier snapshot از موجودی فروشگاه

- **Status:** قید تفکیک از اسناد محصول Confirmed؛ جزئیات operational/reservation policy Open — owner (D-04/D-05/D-06).
- **تاریخ:** 2026-12-18
- **مرتبط:** [موجودی و تأمین](../inventory-and-supply.md)، [ریسک R-01](../../product/RISK_REGISTER.md)، AC-P0-03/04.

## زمینه

گزارش/تأیید/تخصیص تأمین‌کننده به معنی دریافت فیزیکی فروشگاه نیست. Data stale یا source missing unknown است. ترکیب supplier units با store on-hand موجب oversell و تعهد نادرست می‌شود.

## تصمیم قیدشده

- Store availability از فیزیکی on-hand منهای reserved/quarantined/safety stock حساب می‌شود.
- Supplier reported, verified, allocated، PO inbound و delivery-in-transit در مدل جدا باقی می‌مانند.
- فقط مقدار رسید فیزیکی/پذیرفته‌شده inventory movement ایجاد می‌کند.
- Snapshot دارای SKU mapping, source, observed/received times, TTL/status و audit است؛ stale → unknown/fail-closed.
- Reservation اتمی، order-linked, TTL و idempotent؛ cart reserve نمی‌کند.

## پیامدها

دقت و provenance بهتر؛ نیاز به مدل چندbucket، receiving/inspection workflow, TTL decision, race tests و UI status روشن. «فروش تأمین‌شونده» و پرداخت قبل/بعد از confirm **تصمیم‌گیری نشده** و این ADR مجوز کسب‌وکار برای فروش نیست.

## آزمون/بازبینی

AC-P0-03/04، partial receipt/quarantine, concurrency آخرین واحد, expiry, duplicate and supplier outage scenarios. TTL, safety stock, reserve expiry, owner/approver, sourcing and supplier contracts remain open. No live supplier integration or inventory CRUD built.
