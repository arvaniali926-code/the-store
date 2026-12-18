# ارزیابی candidate stack

- **وضعیت:** ارزیابی candidateها به‌علاوهٔ baseline محلی M4/5؛ انتخاب/نصب برای demo انجام شده، اما approval production، hosting و تیم مالک باز است.
- **نسخه / تاریخ:** 2.0 / 2026-12-18
- **منبع:** candidateها و موازنه‌های اولیه در `docs/product/TECHNICAL_REQUIREMENTS.md`؛ محدودیت مهارت/بودجه/میزبان در D-02, D-24, D-25 باز است.

## ارزیابی کوتاه

نیاز اصلی SEO/SSR، RTL فارسی، پنل داخلی، API معتبر و تراکنش‌های قیمت/سفارش/موجودی است؛ اندازهٔ تیم، تجربهٔ زبان، بودجه و host نهایی هنوز معلوم نیست. Repository برای demo محلی Mission 4/5 اکنون Next.js/React/TypeScript، NestJS/TypeScript، Prisma 7 و npm workspaces را دارد؛ این انتخاب برای کار آزمایشی است، نه تأیید Production یا دلیل کافی برای حفظ stack در آینده. modular monolith/SQL تراکنشی همچنان گزینهٔ پیشنهادی target است.

## ماتریس فناوری

| لایه | Candidate پیشنهادی | جایگزین‌های واقعی و موازنه | ریسک/شرط تأیید |
|---|---|---|---|
| Web storefront/admin | **Demo:** Next.js/React/TypeScript و routeهای storefront/admin؛ same-origin API | Vue/Nuxt یا framework تیم؛ SPA خالص تعامل ساده‌تری دارد اما SEO/metadata پیچیده‌تر است | تجربهٔ تیم، SEO و deployment/runtime تولید؛ انتخاب محلی معادل تأیید Production نیست؛ D-24/D-25 |
| Domain/API | **Demo:** NestJS/TypeScript REST با `api/v1` و modular monolith؛ OpenAPI توصیفی | Django/Python، Laravel/PHP، .NET/JVM بر اساس skill تیم | Nest+Next هزینهٔ دو framework/runtime دارد؛ مالکیت skill/on-call هنوز نامشخص است |
| Runtime/toolchain | **Demo:** npm workspaces و TypeScript؛ README حداقل Node 22.12 را برای اجرای محلی ذکر می‌کند | runtime مورد حمایت alternative stack | Node/npm production support matrix و support lifetime پیش از deploy دوباره بررسی شود |
| Primary database | Schema و SQL migration با هدف PostgreSQL؛ runner demo از PGlite local استفاده می‌کند | managed PostgreSQL یا DB رابطه‌ای دیگر بر اساس host/مهارت؛ NoSQL اصلی برای دامنهٔ رابطه‌ای توجیه نشده | PGlite smoke PostgreSQL compatibility proof نیست؛ version، host، geography، backup و هزینه باز D-25 |
| Data access | **Demo:** Prisma 7 schema/client و migration دستی؛ validate/generate و PGlite migration smoke اجرا شده‌اند | SQL مستقیم/typed query یا Drizzle در صورت نیاز به کنترل پایین‌سطح | migration روی PostgreSQL واقعی، query plan، locking/concurrency واقعی و dependency risk هنوز آزموده نشده؛ ADR 0003 |
| Cache/queue | در آغاز بدون Redis، مگر requirement؛ DB transaction/outbox + worker ساده‌تر | Redis/BullMQ یا managed broker برای volume/retry/throughput اثبات‌شده | مزیت Redis باید با failure mode/monitoring/backup/ops توجیه شود؛ D-02/D-29 |
| Search | PostgreSQL FTS + structured filters برای initial catalog؛ benchmark فارسی | OpenSearch/Elasticsearch یا search service با قابلیت typo/ranking | quality Persian stemming/نیم‌فاصله، SKU volume و p95 از corpus واقعی اندازه‌گیری؛ D-26 |
| Object/media | S3-compatible API + CDN abstraction در production آینده؛ local filesystem صرفاً dev | local object store/minio در local یا managed media | provider/region/retention/permissions/cost open؛ اسناد خصوصی و تصاویر عمومی access جدا |
| API contract | **Demo:** REST `/api/v1`, validation, session/RBAC/CSRF و OpenAPI در NestJS | GraphQL فقط اگر نیاز client/query آن اثبات شود | contract محدود به قابلیت‌های M4/5؛ cart/order/payment/provider policy و idempotency آن‌ها هنوز ساخته نشده |
| Test/CI | Vitest unit/service tests، Prisma validate/generate، typecheck/build در repository؛ CI و lint script ندارند | integration/E2E روی PostgreSQL واقعی و CI quality gates بعد از تصمیم | CI host, dependency/security scan, browser, load, PostgreSQL integration و release gate open |

## Baseline محلی M4/5 (نه تصمیم Production)

Repository برای demo از Next.js/React/TypeScript در وب، NestJS/TypeScript در API، Prisma 7 و npm workspaces استفاده می‌کند. PostgreSQL هدف schema است؛ اجرای محلی از PGlite بهره می‌برد. Storefront، admin catalog، supplier/cost/snapshot و physical inventory/ledger در همین modular monolith هستند. build، typecheck و unit/service tests local قابل اجرا هستند.

در این deliverable Redis، worker/outbox، search engine، object storage، API schema codegen، customer/order/payment domain، supplier client، deployment، CI و host اضافه نشده‌اند. `SupplierSourceAdapter` interface است، نه integration. انتخاب‌های موجود برای ساخت و ارزیابی محلی‌اند؛ مالک/تیم می‌تواند stack را پس از D-24/D-25 رد یا تغییر دهد. Next/Nest ممکن است برای تیم کوچک هزینهٔ دو runtime و build داشته باشد؛ جایگزین‌های Python/PHP/.NET باید با مهارت/عملیات واقعی سنجیده شوند.

## انتخاب‌های عملیاتی/Production باز

Production owner هنوز framework/runtime policy، DB vendor/version/region، hosting/domain، secrets, CI, storage/CDN، providerهای پرداخت/SMS/carrier/supplier، observability/analytics، schema مالی و retention را تأیید نکرده است. Installed packages/lockfile فقط وابستگی‌های local demo هستند و approval حقوقی/امنیتی یا cost model محسوب نمی‌شوند.

## دروازهٔ تصمیم

Vertical spike محلی M4/5 اکنون بخشی از RTL storefront، admin/session, schema/migration, exact money، supplier/inventory و build را نمونه‌سازی کرده است. برای تولید، مالک/تیم D-24/D-25 را پاسخ دهد؛ migration/locking روی PostgreSQL واقعی، host/security, privacy, backup/restore, throughput, total operational cost و role/policy approval را جدا بررسی کند؛ سپس ADRها را با تصمیم و evidence به‌روز کند. این سند به‌تنهایی هیچ deploy یا stack انتخابی production را تصویب نمی‌کند.
