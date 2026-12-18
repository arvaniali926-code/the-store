# توسعهٔ محلی Mission 4/5

- **وضعیت:** راهنمای storefront/API و PGlite demo برای دادهٔ مصنوعی؛ نه محیط محصول یا روش production.
- **نسخه / تاریخ:** 2.0 / 2026-12-18
- **قید محیط این Mission:** Docker و Docker Compose در sandbox نصب نیستند؛ migration روی PostgreSQL واقعی در این محیط اجرا/اعتبارسنجی نشده است. PGlite migration/seed smoke با موفقیت اجرا شد، اما PostgreSQL proof نیست.

## پیش‌نیاز و نصب

Node.js نسخهٔ 22.12 یا جدیدتر و npm لازم است. از ریشهٔ repository:

```sh
npm install --legacy-peer-deps
```

وابستگی‌های این workspace با نصب legacy peer resolution در این محیط نصب شده‌اند؛ lockfile در ریشه است.

## اجرای دمو با PGlite

```sh
npm run dev:demo
```

Runner در `tools/dev-pglite.mjs`:

1. PGlite محلی و persistent را در `.local/pglite/` باز می‌کند و TCP PostgreSQL آن را فقط روی `127.0.0.1:54329` در دسترس می‌گذارد (یک اتصال؛ فقط برای توسعه/دمو).
2. migrationهای SQL را در PGlite اعمال می‌کند.
3. seed را با دادهٔ ساختگی در `.local/media/` و حساب مدیر آزمایشی اجرا می‌کند.
4. API و storefront را بالا می‌آورد؛ وب روی `0.0.0.0:3000` و API روی `0.0.0.0:3001` است. Next مسیر `/api/*` را same-origin به API proxy می‌کند.

نشانی‌ها:

- وب: `http://localhost:3000`
- ورود مدیر: `http://localhost:3000/admin/login`
- کاتالوگ مدیر: `http://localhost:3000/admin/catalog`
- مدیریت تأمین‌کننده: `http://localhost:3000/admin/suppliers`
- مدیریت موجودی: `http://localhost:3000/admin/inventory`
- API health: `http://localhost:3001/api/v1/health`
- OpenAPI: `http://localhost:3001/api/docs`

حساب synthetic مدیر: `catalog@example.test` با گذرواژهٔ پیش‌فرض محلی `local-demo-change-me`. می‌توانید پیش از اجرا `DEMO_ADMIN_PASSWORD` را تنظیم کنید؛ seed حداقل ۱۲ نویسه می‌خواهد و در production یا با `DEMO_MODE=false` اجرا نمی‌شود. این حساب/گذرواژه فقط برای demo محلی است و نباید در محیط مشترک استفاده شود.

با `Ctrl+C` سرورها متوقف می‌شوند و داده‌های `.local/` باقی می‌مانند. این مسیر در `.gitignore` است. آن را با دادهٔ واقعی استفاده نکنید یا در artifactهای repository قرار ندهید.

## PostgreSQL محلی (اختیاری و هنوز end-to-end تأییدنشده)

`compose.yaml` یک PostgreSQL 17 با named volume و bind محدود به `127.0.0.1:54329` تعریف می‌کند. `.env.example` صرفاً placeholder آشکارا ساختگی است. پس از نصب Docker می‌توان DB را برای توسعهٔ محلی راه‌اندازی کرد؛ app روی PostgreSQL استاندارد، Docker/Compose و migration آن باید جداگانه تأیید شوند. در این sandbox، PostgreSQL واقعی و Compose end-to-end اجرا نشده‌اند.

`npm run dev:demo` همیشه برای دمو از PGlite استفاده می‌کند. اجرای `npm run dev` به‌جای آن نیازمند `DATABASE_URL` معتبر و schema اعمال‌شده است؛ این repository ادعای production-ready بودن تنظیمات، migration engine، storage یا اتصال Compose ندارد.

## اعتبارسنجی و ساخت

```sh
npm run db:validate --workspace @the-store/api
npm run db:generate --workspace @the-store/api
npm run typecheck
npm test
npm run build
```

این دستورات در این Mission اجرا شده‌اند. Unit/service tests شامل تبدیل دقیق Rial/Toman، privacy/API، freshness `reportedAt` و TTL، جدایی supplier snapshot از physical stock، ledger و bounds رزرو، role metadata، form payloads، labels/formatter/route هستند. API: 46 تست در 13 فایل؛ Web: 13 تست در 4 فایل؛ typecheck، build و `git diff --check` نیز pass شدند. مرورگر Chromium هدفمند/axe برای پنل M5 هم با 21 flow و 14 اجرای axe بدون violation انجام شد؛ ماتریس کامل browser/device محسوب نمی‌شود. SQL migration با runner روی PGlite اجرا شد و seed شش محصول/چهار برند synthetic ساخت؛ probe مستقیم UPDATE/DELETE/TRUNCATE ledger را با SQLSTATE `55000` رد کرد. این معادل `prisma migrate deploy` یا آزمون PostgreSQL واقعی نیست.

## نگهداری امن و مرز دامنه

- seed فقط synthetic catalog data و حساب مدیر آزمایشی می‌سازد؛ هیچ Supplier، offer، cost، snapshot، balance، ledger، discrepancy یا alert rule seed نشده است. رکوردهایی که مدیر دستی وارد می‌کند دادهٔ محیط محلی‌اند و به‌عنوان موجودی زنده/واقعی فرض نشوند.
- Mission 5 پنل و API محلی supplier/inventory دارد؛ اتصال واقعی supplier، import، polling/sync، customer order/cart/payment/shipping، SMS/email/Telegram یا سرویس بیرونی ندارد.
- هزینهٔ خرید private/admin-only است و قیمت فروش/کاتالوگ نیست. Availability عمومی فقط وضعیت کلی می‌دهد؛ TTL پیش‌فرض unset و supplier orderability خاموش است؛ بدون physical stock یا supplier data تازه و صریحاً مجاز پاسخ UNKNOWN است.
- ثبت snapshot تأمین‌کننده موجودی فیزیکی را تغییر نمی‌دهد؛ فقط receipt پذیرفته‌شده یا تعدیل شمارش مستند، از command مستقل، ledger را تغییر می‌دهد. هشدارها محلی‌اند و notification ارسال نمی‌کنند.
- `.env` و گذرواژهٔ محلی را commit یا به محیط مشترک منتقل نکنید؛ مقدار `.env.example` secret نیست.
- PostgreSQL محلی و دادهٔ PGlite backup/recovery تضمین‌شده ندارند. رسانهٔ demo محلی است و تصمیم production storage/rights محسوب نمی‌شود.
- `docs/architecture/mission-4-catalog-review.md` تصمیم‌های باز در taxonomy، مشخصات، قیمت، media و نقش‌ها را ثبت می‌کند.
