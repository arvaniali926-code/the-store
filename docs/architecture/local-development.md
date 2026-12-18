# توسعهٔ محلی Mission 4

- **وضعیت:** راهنمای storefront/API و PGlite demo محلی؛ نه محیط محصول یا روش production.
- **نسخه / تاریخ:** 1.1 / 2026-12-18
- **قید محیط این Mission:** Docker و Docker Compose در sandbox نصب نیستند؛ Compose و migration روی PostgreSQL استاندارد در این محیط اجرا/اعتبارسنجی نشده‌اند.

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
- API health: `http://localhost:3001/api/v1/health`
- OpenAPI: `http://localhost:3001/api/docs`

حساب synthetic مدیر: `catalog@example.test` با گذرواژهٔ پیش‌فرض محلی `local-demo-change-me`. می‌توانید پیش از اجرا `DEMO_ADMIN_PASSWORD` را تنظیم کنید؛ seed حداقل ۱۲ نویسه می‌خواهد و در production یا با `DEMO_MODE=false` اجرا نمی‌شود. این حساب/گذرواژه فقط برای demo محلی است و نباید در محیط مشترک استفاده شود.

با `Ctrl+C` سرورها متوقف می‌شوند و داده‌های `.local/` باقی می‌مانند. این مسیر در `.gitignore` است. آن را با دادهٔ واقعی استفاده نکنید یا در artifactهای repository قرار ندهید.

## PostgreSQL محلی (اختیاری و هنوز end-to-end تأییدنشده)

`compose.yaml` یک PostgreSQL 17 با named volume و bind محدود به `127.0.0.1:54329` تعریف می‌کند. `.env.example` صرفاً placeholder آشکارا ساختگی است. پس از نصب Docker می‌توان DB را برای توسعهٔ محلی راه‌اندازی کرد؛ app روی PostgreSQL استاندارد، Docker/Compose و migration آن باید جداگانه تأیید شوند. در Mission 4 این sandbox چنین آزمونی انجام نشده است.

`npm run dev:demo` همیشه برای دمو از PGlite استفاده می‌کند. اجرای `npm run dev` به‌جای آن نیازمند `DATABASE_URL` معتبر و schema اعمال‌شده است؛ این repository ادعای production-ready بودن تنظیمات، migration engine، storage یا اتصال Compose ندارد.

## اعتبارسنجی و ساخت

```sh
npm run db:validate --workspace @the-store/api
npm run db:generate --workspace @the-store/api
npm run typecheck
npm test
npm run build
```

این دستورات در این Mission اجرا شده‌اند. Unit testها شامل تبدیل دقیق Rial/Toman، اعتبارسنجی مشخصات و query، projection پاسخ public و format/route UI هستند. SQL migration با runner محلی روی PGlite اجرا شده و seed شش محصول، چهار برند و مشخصات synthetic ساخته است؛ این نتیجه معادل `prisma migrate deploy` روی PostgreSQL واقعی یا آزمون PostgreSQL نیست.

## نگهداری امن و مرز دامنه

- فقط از synthetic catalog data استفاده کنید؛ supplier، customer، order، inventory، payment، shipping، SMS، carrier یا اتصال بیرونی اضافه نکنید.
- قیمت ثبت‌شده، موجودی نیست؛ انتشار هم موجودی یا قابلیت خرید را نشان نمی‌دهد.
- `.env` و گذرواژهٔ محلی را commit یا به محیط مشترک منتقل نکنید؛ مقدار `.env.example` secret نیست.
- PostgreSQL محلی و دادهٔ PGlite backup/recovery تضمین‌شده ندارند. رسانهٔ demo محلی است و تصمیم production storage/rights محسوب نمی‌شود.
- `docs/architecture/mission-4-catalog-review.md` تصمیم‌های باز در taxonomy، مشخصات، قیمت، media و نقش‌ها را ثبت می‌کند.
