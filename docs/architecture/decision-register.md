# ثبت تصمیم‌ها، وضعیت‌ها و موارد باز

- **وضعیت:** Mission 5 پیاده‌سازی محلی و آزمایشی دارد؛ هیچ پیشنهاد فنی/سیاست تولیدی به‌عنوان تأیید مالک ثبت نشده. فهرست زیر مرزهای قطعی، پیشنهادها و openها را جدا می‌کند.
- **نسخه / تاریخ:** 2.0 / 2026-12-18
- **مرجع تصمیم مالک:** `docs/product/OPEN_DECISIONS.md`؛ سکوت یا prototype به‌معنی approval نیست.

## تعریف status

| Status | معنی |
|---|---|
| **Confirmed constraint** | قید صریح محصول/مأموریت؛ approval آن از پیاده‌سازی و شواهد آزمون جداست و باید در هر ردیف مستقل مشخص شود |
| **Proposed** | پیشنهاد فنی برای review؛ به‌تنهایی مصوبهٔ production/کسب‌وکار نیست |
| **Open — owner** | پاسخ مالک/مالی/حقوقی/عملیات لازم است |
| **Open — engineering** | نیاز به spike/benchmark یا شناخت team/hosting دارد |
| **Deferred** | عمداً الان انتخاب/ساخته نمی‌شود؛ پیش از trigger بازبینی لازم است |
| **Out of scope** | در Mission 5/این تحویل انجام یا مجاز نشده؛ دامنهٔ پیشین به‌تنهایی وضعیت فعلی را تعیین نمی‌کند |

ADRهای status `Proposed` یا `Open` از owner acceptance جلوگیری نمی‌کنند، اما هیچ‌کدام deployment یا هزینهٔ provider را مجاز نمی‌کنند.

## تصمیم‌ها و dependencies

| ID | موضوع | وضعیت فعلی | پیشنهاد/قید | تأیید یا اقدام لازم | ADR |
|---|---|---|---|---|---|
| A-01 | معماری آغازین | **Proposed** | modular monolith با مرزهای module؛ microservices نه پیش‌فرض | review فنی؛ extraction threshold | [0001](adr/0001-modular-monolith.md) |
| A-02 | stack web/API | **Proposed / D-24 open** | Next/React/TS + Nest/TS candidate؛ alternatives remain viable | skill/team, hosting, RTL/SEO spike; owner/lead | [0002](adr/0002-candidate-application-stack.md) |
| A-03 | تراکنش و cache | **Proposed / D-25 open** | PostgreSQL truth; Redis/search independent deferred until evidence | DB/host lifecycle, backup, ORM, job/tool selection | [0003](adr/0003-postgresql-and-optional-infrastructure.md) |
| A-04 | حسابداری پول | **قید confirmed؛ واحد ledger Open — owner** | no float; proposed IRR whole units and explicit Toman display factor | D-08 owner/accountant; provider D-10/D-11; tax D-17 | [0004](adr/0004-exact-money-and-explicit-units.md) |
| A-05 | supplier stock/on-hand | **قید confirmed؛ local fail-closed implementation; operational policy Open — owner** | snapshot و ledger فیزیکی جدا؛ stale/unknown قطعیت نیست؛ TTL unset و supplier-sale off پیش‌فرض | D-04/D-05/D-06/D-23، R-01، evidence و owner approval | [0005](adr/0005-inventory-source-separation.md), [0010](adr/0010-physical-inventory-ledger.md), [0011](adr/0011-availability-freshness-and-alerts.md) |
| A-06 | API contract | **Proposed for Production; local REST implemented** | `/api/v1`, validation, session/RBAC/CSRF and dynamic Swagger for M4/5; idempotency rules for order/payment remain future | contract/version review and generated compatibility tests before external clients | [0006](adr/0006-versioned-rest-contracts.md) |
| A-07 | Hosting/region | **Open — owner/engineering** | no vendor, geography, domain, CDN/WAF or plan selected | D-02/D-17…D-20/D-25; legal, cost, reachability | [0007](adr/0007-hosting-selection-deferred.md) |
| A-08 | Secrets/environments | **Confirmed safeguard; production mechanism Open** | no secrets in Git; isolated environment; local-only fake DB values | secret manager and IAM once host selected | [0008](adr/0008-environment-and-secret-boundaries.md) |
| A-09 | Auth/OTP/guest | **Open — owner** | adapter-agnostic identity and RBAC concept; provider/mode not chosen | D-12…D-14, D-23; legal/privacy/security | — |
| A-10 | PSP/SMS/carrier/supplier | **Open — owner** | no provider/API/contract/integration | D-04…D-16; never use real service in this mission | — |
| A-11 | Locale/market | **قید confirmed؛ توسعهٔ بازار Open** | Iran fa-IR/RTL/Toman display; locale/currency/market separated | D-08/D-28; brand/fonts/licensing remain open | — |
| A-12 | SLO/backup/capacity | **Proposed / D-29 open** | use product NFR values as planning targets only | traffic, monthly budget, support/on-call, RPO/RTO | — |
| A-13 | Legal/privacy/retention | **Open — owner/qualified adviser** | do not invent legal claim, retention or tax rule | D-17…D-20 and current professional review | — |
| A-14 | Mission 2 design | **Confirmed preservation constraint** | keep prototype unchanged; it remains fictional/demo, not an operational spec. M4/5 UI uses the design as a reference | current storefront/admin browser and accessibility review is still a future QA gate | — |
| A-15 | Product features/deploy | **Out of scope** | no real provider, orders/cart/payment/shipping, external notifications, deployment, purchase or Mission 6 | explicit separate owner approval required | — |
| A-16 | Mission 5 supplier/inventory delivery | **Implemented locally; production/policy approval open** | manual supplier/cost/snapshot admin, physical ledger, discrepancies, alerts and fail-closed public status; no real data source | owner confirms TTL/safety/orderability/roles; engineering verifies PostgreSQL and concurrency before production | [0009](adr/0009-supplier-offers-and-cost-history.md), [0010](adr/0010-physical-inventory-ledger.md), [0011](adr/0011-availability-freshness-and-alerts.md) |

## مهم‌ترین blockers و ترتیب پیشنهادی پاسخ

1. D-02 budget/operating cost and D-24 team/stack؛ D-25 hosting/geography (بدون commitment).
2. D-08 money unit + D-07/D-09 pricing/FX; D-04…D-06 source and stock policy.
3. D-12…D-16 identity, payment, messaging and shipping; D-17…D-20 legal/privacy/returns/warranty.
4. D-23 roles/dual approval, D-27 analytics/privacy, D-28 localization scope, D-29 SLO/volume and D-30 support ownership.

این ترتیب می‌تواند با roadmap/مالک تغییر کند؛ هیچ اطلاعات credential درخواست نمی‌شود.

## وضعیت تحویل Mission 4/5

- اسناد معماری/ADRها پیشنهادهای فنی‌اند؛ policy owner و deployment approval از implementation محلی جداست.
- Schema/migration/API/UI/tests محلی M4/M5 وجود دارند؛ داده‌های seed کاتالوگ synthetic هستند و stock/supplier/cost زنده وارد نشده است.
- runner دمو PGlite است؛ Docker/Compose در محیط حاضر نیست. سازگاری PostgreSQL واقعی و concurrent race در PostgreSQL هنوز تأیید نشده‌اند.
- هیچ سرویس بیرونی، supplier credential، SMS/email/Telegram، order/payment/shipping، purchase، deploy یا Mission 6 اجرا نشده است.
- Mission 5 در branch فعال نگهداری می‌شود؛ push/merge انجام نشده. مراحل بعدی و سیاست‌های مالکانه باید جداگانه تصویب شوند.
