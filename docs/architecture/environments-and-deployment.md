# محیط‌ها و معماری انتشار

- **وضعیت:** مدل محیط Production پیشنهادی؛ M4/5 local demo شامل Web/API/PGlite است، اما میزبان، region، domain، CI/CD و deploy production انتخاب/ساخته نشده‌اند.
- **نسخه / تاریخ:** 2.0 / 2026-12-18
- **مرز مأموریت:** local demo فقط synthetic؛ بدون staging واقعی، production, DNS, account یا سرویس خریداری‌شده.

## محیط‌ها

| محیط | هدف | داده/اتصال مجاز در پیشنهاد | دسترسی و جداسازی |
|---|---|---|---|
| Local | `npm run dev:demo`، storefront/admin و API با PGlite | فقط catalog ساختگی؛ هیچ supplier/offer/cost/snapshot/balance یا داده مشتری seed نمی‌شود؛ بدون credential بیرونی | PGlite روی loopback، فایل‌های runtime زیر `.local` ignore؛ `.env` محلی ignore |
| Test/CI | unit/integration/contract و migration | DB موقت، fixtures ساختگی، fake provider | ephemeral؛ هیچ production secret/network dependency |
| Preview | review UI/branch build، اگر در مرحلهٔ آینده لازم شد | synthetic؛ noindex؛ mock adapter | URL/credential محدود؛ app/browser relative routes، no localhost backend |
| Staging | rehearsal شبه‌واقعی قبل از release | دادهٔ مصنوعی/ناشناس؛ provider sandbox فقط پس از تایید مالک/قرارداد | حساب‌ها، secrets، DB/object store و network جدا از prod |
| Production | فروش واقعی پس از تمام گیت‌ها و go/no-go مالک | فقط داده/اتصال مجاز، retention و backup مصوب | VPC/private network، identity محدود، MFA، monitoring/on-call؛ در حال حاضر تعریف اجرایی ندارد |

محیط نام‌گذاری‌شده به‌تنهایی جداسازی نیست؛ database, service account, storage, logs, queue, encryption key, callback URL, network policy و secret store باید per-environment مستقل باشند. Production config/value/credential در repository یا نمونه‌فایل قرار نمی‌گیرد.

## شکل deploy مفهومی

[نمودار استقرار](diagrams/deployment.md) یک web/edge، API modular monolith، worker از همان codebase، PostgreSQL تراکنشی و adapterها را نشان می‌دهد. Web و API ممکن است در شروع هم‌خانواده/یک deployable یا processهای جدا باشند؛ hosting و routing پس از آزمایش stack انتخاب می‌شود. Worker process جدا فقط برای lifecycle/retry/scale است، نه microservice دامنه‌ای. PostgreSQL تنها مرجع تراکنشی؛ object storage برای فایل و Redis/queue فقط وقتی نیاز اثبات شد.

## فرایند release پیشنهادی آینده

1. pull request: format/lint/type-check، unit/integration/contract، build، dependency/secret scan و migration lint.
2. build یک artifact immutable؛ نسخه/commit/SBOM/provenance مطابق tooling آینده ثبت شود.
3. artifact همان‌ساخت به staging برود؛ synthetic smoke، accessibility/security smoke، migration compatibility و worker checks.
4. approval انسانی و checklist release؛ production deploy فقط با دسترسی/بودجه/legal/contract approved. این مرحله در این Mission انجام نمی‌شود.
5. schema expand/contract: نسخهٔ قدیمی و جدید موقتاً همزیستی داشته باشند؛ backup/check قبل از migration؛ rollback یا forward-fix مستند.
6. readiness/liveness، graceful shutdown/drain worker، rollback قابل اجرا، feature flag/kill-switch برای مسیر پرریسک.

## شبکه، TLS و اتصال‌ها

- Browser از same-origin HTTPS استفاده می‌کند؛ hostname داخلی API/DB و secret هیچ‌گاه به client نمی‌رسد.
- DB/object private؛ ingress public فقط web/APIهای مشخص؛ provider webhook route حداقلی و verify شده.
- outbound egress allowlist/observed؛ provider timeout/retry محدود؛ callback با signature/time/replay verification.
- DNS, CDN/WAF, certificate, geography, latency داخل ایران، sanctions/terms/قانون دسترسی باید با مالک/مشاور/میزبان منتخب ارزیابی شود. این سند region/provider را حدس نمی‌زند.

## Backup، recovery و عملیات

پیشنهاد NFR اولیه: RPO ≤24h و RTO ≤8h برای برنامه‌ریزی، نه SLA؛ ممکن است برای سفارش/پرداخت ناکافی باشد. مالک و فنی باید هدف، retention، encryption, failure domain، media/DB consistency، on-call و runbook را تصویب کنند. Restore drill پیش از launch و سپس دوره‌ای gate است. در این مأموریت backup job یا deployment config ایجاد نشده.

## Go-live gate و حالت فعلی

پیش از production: D-02/D-17…D-20/D-23…D-25/D-29، approval ADRها، hosting/contract review، data policy، MFA/secret management، payment/stock/reconciliation tests، accessibility/browser/load/security QA، backup restore، support/runbook و go/no-go کتبی. فعلاً **هیچ staging یا production آماده/فعال نیست**؛ M4/5 local app, Prisma schema و SQL migration وجود دارد، اما فقط PGlite smoke شده و نه PostgreSQL واقعی/deploy.
