# Architecture Decision Records (ADR)

- **وضعیت فهرست:** ADRها مستقل و قابل بازبینی‌اند؛ تا ثبت approval همه پیشنهادها provisional هستند.
- **تاریخ:** 2026-12-18
- **قالب status:** `Proposed` = پیشنهاد، نه پذیرش نهایی؛ `Open` = تصمیم تعمداً به‌تعویق و بدون گزینهٔ vendor؛ `Superseded` فقط با ADR جدید و پیوند تاریخ‌دار.

| ADR | عنوان | Status |
|---|---|---|
| [0001](0001-modular-monolith.md) | Modular monolith برای نسخهٔ آغازین | Proposed for production; local M4/5 follows module shape |
| [0002](0002-candidate-application-stack.md) | Candidate web/API stack | Proposed for production; local stack implemented; D-24 open |
| [0003](0003-postgresql-and-optional-infrastructure.md) | PostgreSQL و defer زیرساخت اختیاری | Proposed; PGlite local, real hosting/PG open |
| [0004](0004-exact-money-and-explicit-units.md) | پول دقیق و واحدهای صریح | Local code has exact price/cost paths; accounting policy D-08 open |
| [0005](0005-inventory-source-separation.md) | جداسازی موجودی منبع و فروشگاه | Confirmed product constraint; operational policy open |
| [0006](0006-versioned-rest-contracts.md) | REST نسخه‌دار و idempotency | Proposed for Production; local catalog/admin routes exist; order/provider open |
| [0007](0007-hosting-selection-deferred.md) | عدم انتخاب میزبان/region در Mission 3 | Open; D-02/D-25 |
| [0008](0008-environment-and-secret-boundaries.md) | جداسازی محیط و secret boundary | Confirmed safeguard; mechanism proposed/open |
| [0009](0009-supplier-offers-and-cost-history.md) | پیشنهاد تأمین و تاریخچهٔ دقیق هزینهٔ خرید | Proposed; local implementation, owner/accounting approval open |
| [0010](0010-physical-inventory-ledger.md) | موجودی فیزیکی با ledger و کنترل تراکنشی | Proposed; local implementation, production PostgreSQL/concurrency evidence open |
| [0011](0011-availability-freshness-and-alerts.md) | availability fail-closed، freshness و هشدار محلی | Proposed; local logic, TTL/supplier-sale/alerts owner policies open |

هیچ ADR این پوشه انتخاب پرداخت‌یار، پیامک، حمل، تأمین، domain/hosting، هزینه، سیاست قانونی یا قابلیت تجاری را تصویب نمی‌کند. وضعیت و وابستگی‌ها در [decision register](../decision-register.md) است. هر تصمیم بعد از review با تاریخ، approver (نقش)، evidence و اثر فایل‌های مرتبط ثبت شود؛ secret یا credential را در ADR درج نکنید.
