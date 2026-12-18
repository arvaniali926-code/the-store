# ثبت تصمیم‌ها، وضعیت‌ها و موارد باز

- **وضعیت:** هیچ پیشنهاد فنی production به‌عنوان مورد تصویب‌شده ثبت نشده؛ فهرست زیر مرزهای تأییدشده، پیشنهادها و openها را جدا می‌کند.
- **نسخه / تاریخ:** 1.0 / 2026-12-18
- **مرجع تصمیم مالک:** `docs/product/OPEN_DECISIONS.md`؛ سکوت یا prototype به‌معنی approval نیست.

## تعریف status

| Status | معنی |
|---|---|
| **Confirmed constraint** | قید صریح محصول/مأموریت؛ امکان پیاده‌سازی‌اش هنوز آزموده نشده |
| **Proposed** | پیشنهاد فنی برای review؛ به‌تنهایی مصوبهٔ production/کسب‌وکار نیست |
| **Open — owner** | پاسخ مالک/مالی/حقوقی/عملیات لازم است |
| **Open — engineering** | نیاز به spike/benchmark یا شناخت team/hosting دارد |
| **Deferred** | عمداً الان انتخاب/ساخته نمی‌شود؛ پیش از trigger بازبینی لازم است |
| **Out of scope** | در Mission 3 انجام/مجاز نیست |

ADRهای status `Proposed` یا `Open` از owner acceptance جلوگیری نمی‌کنند، اما هیچ‌کدام deployment یا هزینهٔ provider را مجاز نمی‌کنند.

## تصمیم‌ها و dependencies

| ID | موضوع | وضعیت فعلی | پیشنهاد/قید | تأیید یا اقدام لازم | ADR |
|---|---|---|---|---|---|
| A-01 | معماری آغازین | **Proposed** | modular monolith با مرزهای module؛ microservices نه پیش‌فرض | review فنی؛ extraction threshold | [0001](adr/0001-modular-monolith.md) |
| A-02 | stack web/API | **Proposed / D-24 open** | Next/React/TS + Nest/TS candidate؛ alternatives remain viable | skill/team, hosting, RTL/SEO spike; owner/lead | [0002](adr/0002-candidate-application-stack.md) |
| A-03 | تراکنش و cache | **Proposed / D-25 open** | PostgreSQL truth; Redis/search independent deferred until evidence | DB/host lifecycle, backup, ORM, job/tool selection | [0003](adr/0003-postgresql-and-optional-infrastructure.md) |
| A-04 | حسابداری پول | **قید confirmed؛ واحد ledger Open — owner** | no float; proposed IRR whole units and explicit Toman display factor | D-08 owner/accountant; provider D-10/D-11; tax D-17 | [0004](adr/0004-exact-money-and-explicit-units.md) |
| A-05 | supplier stock/on-hand | **قید confirmed؛ operational policy Open — owner** | separate source snapshot/status and store physical stock; stale=unknown | D-04/D-05/D-06, R-01 and supplier evidence | [0005](adr/0005-inventory-source-separation.md) |
| A-06 | API contract | **Proposed** | versioned REST/OpenAPI, schema validation and idempotency | auth model, API shape, team review | [0006](adr/0006-versioned-rest-contracts.md) |
| A-07 | Hosting/region | **Open — owner/engineering** | no vendor, geography, domain, CDN/WAF or plan selected | D-02/D-17…D-20/D-25; legal, cost, reachability | [0007](adr/0007-hosting-selection-deferred.md) |
| A-08 | Secrets/environments | **Confirmed safeguard; production mechanism Open** | no secrets in Git; isolated environment; local-only fake DB values | secret manager and IAM once host selected | [0008](adr/0008-environment-and-secret-boundaries.md) |
| A-09 | Auth/OTP/guest | **Open — owner** | adapter-agnostic identity and RBAC concept; provider/mode not chosen | D-12…D-14, D-23; legal/privacy/security | — |
| A-10 | PSP/SMS/carrier/supplier | **Open — owner** | no provider/API/contract/integration | D-04…D-16; never use real service in this mission | — |
| A-11 | Locale/market | **قید confirmed؛ توسعهٔ بازار Open** | Iran fa-IR/RTL/Toman display; locale/currency/market separated | D-08/D-28; brand/fonts/licensing remain open | — |
| A-12 | SLO/backup/capacity | **Proposed / D-29 open** | use product NFR values as planning targets only | traffic, monthly budget, support/on-call, RPO/RTO | — |
| A-13 | Legal/privacy/retention | **Open — owner/qualified adviser** | do not invent legal claim, retention or tax rule | D-17…D-20 and current professional review | — |
| A-14 | Mission 2 design | **Confirmed preservation constraint** | preserve approved design/prototype; it remains demo, not production | separate owner design approval gate before visual implementation | — |
| A-15 | Product features/deploy | **Out of scope** | no commercial behavior, live provider, deployment, purchase or Mission 4 | explicit separate owner approval required | — |

## مهم‌ترین blockers و ترتیب پیشنهادی پاسخ

1. D-02 budget/operating cost and D-24 team/stack؛ D-25 hosting/geography (بدون commitment).
2. D-08 money unit + D-07/D-09 pricing/FX; D-04…D-06 source and stock policy.
3. D-12…D-16 identity, payment, messaging and shipping; D-17…D-20 legal/privacy/returns/warranty.
4. D-23 roles/dual approval, D-27 analytics/privacy, D-28 localization scope, D-29 SLO/volume and D-30 support ownership.

این ترتیب می‌تواند با roadmap/مالک تغییر کند؛ هیچ اطلاعات credential درخواست نمی‌شود.

## وضعیت تحویل Mission 3

- اسناد 16گانه و diagram/ADRها، پیشنهاد فنی و توصیف هستند.
- foundation محلی فقط یک PostgreSQL loopback Compose؛ Docker در این محیط موجود نیست و تست Compose نشده.
- هیچ app/schema/API/CI/infra production ایجاد یا اجرا نشده؛ هیچ سرویس بیرونی یا secret واقعی وجود ندارد.
- commit Mission 3 باید جدا از Mission 1/2 روی branch فعال بماند؛ بدون push/merge.
- کار Mission 4 فقط پس از review و approval صریح مالک آغاز شود.
