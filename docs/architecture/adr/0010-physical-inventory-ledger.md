# ADR-0010: موجودی فیزیکی با ledger و کنترل تراکنشی

- **Status:** Proposed؛ مدل/رفتار محلی در Mission 5 پیاده شده؛ owner approval برای policy عملیاتی نیاز است.
- **تاریخ:** 2026-12-18
- **مرتبط:** [ADR-0005](0005-inventory-source-separation.md)، [موجودی و تأمین](../inventory-and-supply.md)، [مدل داده](../data-model.md)، D-04…D-06/D-23.

## زمینه

ثبت تغییر balance بدون before/after، actor، علت و reference قابل تطبیق نیست. درخواست‌های هم‌زمان می‌توانند رزرو را بیش از موجودی کنند. گزارش تأمین‌کننده نباید در این mutationها به فیزیکی تبدیل شود.

## تصمیم پیشنهادی و پیاده‌شده

- `InventoryBalance` برای هر variant شمارنده‌های صحیح onHand/reserved/quarantined/damaged/safetyStock و version دارد.
- `sellable = max(0, onHand - reserved - quarantined - damaged - safetyStock)`؛ reserved/quarantined/damaged زیرمجموعهٔ فیزیکی‌اند. Check constraint مانع مقدار منفی و خروج مجموع زیرمجموعه‌ها از onHand است.
- هر تغییر با رویداد مشخص `RECEIPT`, `ADJUSTMENT`, `RESERVE`, `RELEASE`, `DISPATCH`, `CONDITION_CHANGE` یا `SAFETY_STOCK` انجام می‌شود؛ reason و reference اجباری‌اند.
- مسیر هر command در transaction `SERIALIZABLE` balance را `SELECT FOR UPDATE` می‌کند، state را اعتبارسنجی می‌کند، balance version را افزایش می‌دهد و `InventoryLedger` before/after را append می‌کند؛ audit در همان transaction است.
- `RECEIPT` برای ورود فیزیکی پذیرفته‌شده است؛ `ADJUSTMENT` می‌تواند on-hand را فقط به‌عنوان اصلاح شمارش با reason/reference صریح تغییر دهد. Snapshot، گزارش، verification یا alert هیچ balance movement خودکاری نمی‌سازد.
- `InventoryDiscrepancy` از adjustment جداست؛ حل discrepancy بدون ledger movement موجودی را تغییر نمی‌دهد.
- Ledger در application فقط append می‌شود و migration برای `UPDATE`, `DELETE` و `TRUNCATE` trigger بازدارنده نصب می‌کند؛ FKهای actor و offer نیز `RESTRICT` هستند تا حذف مرجع نتواند با `SET NULL` سطر قدیمی را تغییر دهد. trigger حفاظت در برابر DML عادی است، نه در برابر مالک/DBA دارای اختیار DDL یا امکان غیرفعال‌کردن trigger. کاربر مدیر باید غیرفعال/آرشیو شود، نه hard-delete، پس از ثبت ledger.

## گزینه‌های بررسی‌شده

- ذخیره فقط balance: رد؛ تاریخچه/actor/reason از بین می‌رود.
- تغییر موجودی از راه supplier snapshot: رد؛ source contamination و oversell.
- تراکنش بدون قفل/version: رد؛ race روی رزرو/خروج.
- order-linked reservation یا سفارش کامل: خارج از Mission 5؛ شمارندهٔ رزرو اینجا سفارش مشتری ایجاد نمی‌کند.

## پیامد و موارد باز

Ledger/version و constraints قابل پیگیری‌اند؛ سطر location/batch/serial، cycle-count policy، reservation idempotency/expiry، approval دومرحله‌ای، reconciliation و isolation retry policy برای owner/engineering بازند. در test suite concurrency سناریو با transaction mock سنجیده می‌شود؛ PostgreSQL واقعی در دسترس/آزموده نشده، پس race behavior نهایی تضمین ادعا نمی‌شود.

## آزمون و شواهد

Unit tests رد منفی، over-reserve، قید variant برای receipt و before/after را بررسی می‌کنند؛ تست concurrent reservations بررسی می‌کند سرویس lock و Serializable isolation را درخواست کند. در 2026-12-18 migration/trigger روی PGlite اجرا و DML مستقیم UPDATE/DELETE/TRUNCATE با SQLSTATE `55000` رد شد؛ این آزمون معادل PostgreSQL واقعی یا بررسی race نیست.
