# ارزیابی candidate stack

- **وضعیت:** ارزیابی و پیشنهاد فنی؛ هیچ گزینه‌ای با approval مالک/تیم نهایی یا نصب نشده است.
- **نسخه / تاریخ:** 1.0 / 2026-12-18
- **منبع:** candidateها و موازنه‌های اولیه در `docs/product/TECHNICAL_REQUIREMENTS.md`؛ محدودیت مهارت/بودجه/میزبان در D-02, D-24, D-25 باز است.

## ارزیابی کوتاه

نیاز اصلی، SEO و SSR برای صفحات عمومی، RTL فارسی، پنل داخلی، API معتبر، تراکنش‌های قیمت/سفارش/موجودی، و عملیات ساده برای تیم نامشخص است. در چنین زمینه‌ای modular monolith و SQL تراکنشی ارجح بر microservices/NoSQL پیش‌فرض‌اند. از آنجا که اندازهٔ تیم، تجربهٔ زبان، قیمت میزبانی و قانون محل داده معلوم نیست، stack زیر **پیشنهاد قابل‌رد/تغییر** است، نه «انتخاب انجام‌شده».

## ماتریس فناوری

| لایه | Candidate پیشنهادی | جایگزین‌های واقعی و موازنه | ریسک/شرط تأیید |
|---|---|---|---|
| Web storefront/admin | React + TypeScript + SSR framework (مثلاً Next.js)؛ web app تماس با same-origin API | Vue/Nuxt یا SSR server-side در framework تیم؛ SPA خالص سریع‌تر برای تعامل، اما SEO/initial content/metadata پیچیده‌تر | تجربهٔ تیم، SSR/SEO ضرورت، deployment/runtime support و RTL benchmark؛ D-24/D-25 |
| Domain/API | NestJS + TypeScript + REST برای boundary و DI/module conventions؛ یک modular monolith | Django/Python، Laravel/PHP، .NET/JVM؛ اگر تیم متخصص است، می‌تواند maintenance ساده‌تر از هم‌زبانی TypeScript باشد | Nest+Next دو framework/دو runtime concern و cost هماهنگی؛ skill/on-call از preference شخصی مهم‌تر |
| Runtime/toolchain | supported Node.js LTS در زمان اجرا؛ TS strict و pinned lockfile بعد از approval | runtime مورد حمایت alternative stack | نسخهٔ روز deployment و support lifetime دوباره بررسی شود؛ Node موجود در sandbox دلیل انتخاب/compatibility نیست |
| Primary database | PostgreSQL برای FK/constraints/transactions/locking/JSONB محدود/FTS | managed PostgreSQL یا SQL Server/MySQL در صورت میزبان/مهارت؛ NoSQL اصلی برای order/inventory رابطه‌ای توجیه نشده | PostgreSQL محلی فقط scaffold؛ version, managed host, geography, backups و cost باز D-25 |
| Data access | هنوز انتخاب نشده: SQL واضح/typed query؛ Prisma/Drizzle فقط پس از schema/migration proof | ORM کامل developer speed vs SQL کنترل‌شده/کم abstraction | تست locking/migration/constraint/query plan و dependency risk؛ ADR 0003 |
| Cache/queue | در آغاز بدون Redis، مگر requirement؛ DB transaction/outbox + worker ساده‌تر | Redis/BullMQ یا managed broker برای volume/retry/throughput اثبات‌شده | مزیت Redis باید با failure mode/monitoring/backup/ops توجیه شود؛ D-02/D-29 |
| Search | PostgreSQL FTS + structured filters برای initial catalog؛ benchmark فارسی | OpenSearch/Elasticsearch یا search service با قابلیت typo/ranking | quality Persian stemming/نیم‌فاصله، SKU volume و p95 از corpus واقعی اندازه‌گیری؛ D-26 |
| Object/media | S3-compatible API + CDN abstraction در production آینده؛ local filesystem صرفاً dev | local object store/minio در local یا managed media | provider/region/retention/permissions/cost open؛ اسناد خصوصی و تصاویر عمومی access جدا |
| API contract | REST + OpenAPI versioned، schema validation، idempotency | GraphQL فقط اگر نیاز client/query و cost آن اثبات شود | هیچ API فعلی نیست؛ contract پس از policy/auth decisions ساخته شود |
| Test/CI | unit/integration/contract/E2E; ephemeral Postgres; lint/type/security/dependency checks | tools بر اساس stack و CI budget | tool/version/CI host, license, artifact rules open؛ no pipeline yet |

## پیشنهاد baseline برای prototype تکنیکی آینده

اگر D-24 نشان دهد تیم TypeScript/React تجربه دارد و D-25 اجرای Node/PostgreSQL را از نظر پشتیبانی/محل داده/هزینه تأیید کند، baseline آزمایشی این است:

- Next.js/React/TypeScript برای UI SSR و composition؛ همهٔ contractهای حیاتی در API.
- NestJS/TypeScript API و worker process از همان codebase/module graph.
- PostgreSQL برای منبع حقیقت و migration/constraints؛ ابتدا index/FTS خود DB.
- Redis و search engine مستقل defer؛ outbox/job engine را پس از throughput/ops proof انتخاب.
- object storage و external adapter interfaces بعد از بررسی provider؛ فعلاً provider/secret/asset حقیقی نداریم.

این stack از هم‌زبانی و library reuse سود می‌برد، اما Next/Nest جدا می‌تواند build/observability/SSR proxy و deployment را پیچیده کند؛ برای تیم کوچک متخصص Python/PHP/.NET، Django/Laravel/ASP.NET یکپارچه‌تر و مطمئن‌تر است. Decision record 0002 به همین علت `Proposed` است و لازم نیست stack پیشنهادی حفظ شود.

## انتخاب‌های عمداً انجام‌نشده

Package manager/monorepo/tooling، framework version، ORM، API schema generator، auth/IdP، queue implementation، storage/CDN، provider payment/SMS/carrier/supplier، CI host، hosting country/domain، observability vendor، analytics، image processor و schema مالی production انتخاب نشده‌اند. npm registry/local Node برای ارزیابی موازنه به‌کار رفته، نه اینکه dependency به پروژه افزوده یا version تأیید شده باشد.

## دروازهٔ تصمیم

پیش از pin کردن stack: مالک/تیم D-24 را پاسخ دهد؛ یک vertical spike کوچک بدون داده/پرداخت زنده روی RTL/SEO، schema migration/transaction, money exactness و build/deploy local انجام شود؛ performance/network-hosting/security constraints و total operational cost بررسی شود؛ ADRها با گزینهٔ منتخب و شواهد update شوند. این Mission spike یا app implementation انجام نداده.
