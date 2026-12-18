# Architecture Decision Records (ADR)

- **وضعیت فهرست:** ADRها مستقل و قابل بازبینی‌اند؛ تا ثبت approval همه پیشنهادها provisional هستند.
- **تاریخ:** 2026-12-18
- **قالب status:** `Proposed` = پیشنهاد، نه پذیرش نهایی؛ `Open` = تصمیم تعمداً به‌تعویق و بدون گزینهٔ vendor؛ `Superseded` فقط با ADR جدید و پیوند تاریخ‌دار.

| ADR | عنوان | Status |
|---|---|---|
| [0001](0001-modular-monolith.md) | Modular monolith برای نسخهٔ آغازین | Proposed |
| [0002](0002-candidate-application-stack.md) | Candidate web/API stack | Proposed; D-24 open |
| [0003](0003-postgresql-and-optional-infrastructure.md) | PostgreSQL و defer زیرساخت اختیاری | Proposed; hosting open |
| [0004](0004-exact-money-and-explicit-units.md) | پول دقیق و واحدهای صریح | Proposed; D-08 owner approval required |
| [0005](0005-inventory-source-separation.md) | جداسازی موجودی منبع و فروشگاه | Confirmed product constraint; operational policy open |
| [0006](0006-versioned-rest-contracts.md) | REST نسخه‌دار و idempotency | Proposed |
| [0007](0007-hosting-selection-deferred.md) | عدم انتخاب میزبان/region در Mission 3 | Open; D-02/D-25 |
| [0008](0008-environment-and-secret-boundaries.md) | جداسازی محیط و secret boundary | Confirmed safeguard; mechanism proposed/open |

هیچ ADR این پوشه انتخاب پرداخت‌یار، پیامک، حمل، تأمین، domain/hosting، هزینه، سیاست قانونی یا قابلیت تجاری را تصویب نمی‌کند. وضعیت و وابستگی‌ها در [decision register](../decision-register.md) است. هر تصمیم بعد از review با تاریخ، approver (نقش)، evidence و اثر فایل‌های مرتبط ثبت شود؛ secret یا credential را در ADR درج نکنید.
