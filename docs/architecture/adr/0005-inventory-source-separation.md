# ADR-0005: جداسازی supplier snapshot از موجودی فروشگاه

- **Status:** قید تفکیک از اسناد محصول Confirmed؛ پیاده‌سازی محدود source separation در Mission 5؛ جزئیات operational/reservation/supplier-sale policy همچنان Open — owner (D-04/D-05/D-06).
- **تاریخ:** 2026-12-18
- **مرتبط:** [موجودی و تأمین](../inventory-and-supply.md)، [ریسک R-01](../../product/RISK_REGISTER.md)، AC-P0-03/04.

## زمینه

گزارش/تأیید/تخصیص تأمین‌کننده به معنی دریافت فیزیکی فروشگاه نیست. Data stale یا source missing unknown است. ترکیب supplier units با store on-hand موجب oversell و تعهد نادرست می‌شود.

## تصمیم قیدشده

- فرمول محلی sellable: `max(0, onHand - reserved - quarantined - damaged - safetyStock)`؛ قیدها و محاسبهٔ مرکزی در کد هستند.
- Supplier reported/verified، قیمت خرید و snapshotها از balance فیزیکی جدا باقی می‌مانند؛ PO/inbound/order در این Mission پیاده نشده‌اند.
- `RECEIPT` ثبت رسید فیزیکیِ پذیرفته‌شده است؛ `ADJUSTMENT` فقط برای اصلاح شمارش فیزیکیِ مستند می‌تواند on-hand را تغییر دهد. هیچ snapshot/verification منبعی balance را تغییر نمی‌دهد.
- Snapshot دارای variant/offer، source، reported/received time، TTL اختیاری، verification، reviewer و audit است؛ stale/unknown/unverified ردپذیر و fail-closed هستند.
- شمارندهٔ رزرو صرفاً عملیات دستی موجودی است، نه reservation مشتری/order، idempotency یا TTL؛ cart/customer وجود ندارد.
- Availability عمومی صرفاً status دارد؛ supplier orderability به policy سراسری خاموش و opt-in offer و snapshot تازه/تأییدشده وابسته است. این guardها تصمیم مالک دربارهٔ کسب‌وکار را جایگزین نمی‌کنند.

## پیامدها

دقت/provenance بهتر و دادهٔ منبع از موجودی فیزیکی جداست. Migration، API مدیریتی، پنل محلی و تست‌های deterministic/unit اضافه شدند. «فروش تأمین‌شونده»، TTL/safety-stock values، reservation expiry، owner/approver، sourcing و قرارداد تأمین همچنان تصمیم‌گیری نشده‌اند؛ ADR مجوز فروش، واقعی‌بودن داده یا اتصال نیست.

## آزمون/بازبینی

Unit tests جدایی supplier quantity از store on-hand، stale/unknown fail-closed، freshness/TTL، reservation bounds، ledger before/after و lock/isolation intent را پوشش می‌دهند. Concurrency test فعلی service-level با transaction mock است؛ اثبات race در PostgreSQL واقعی هنوز انجام نشده. M5 migration با runner روی PGlite اجرا و seed smoke گذرانده است؛ این مدرک معادل PostgreSQL نیست. partial receipt workflow، customer reservation expiry/idempotency و supplier outage واقعی خارج/باز هستند.
