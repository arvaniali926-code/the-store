# فروشگاه لپ‌تاپ — کاتالوگ آزمایشی Mission 4

این مخزن شامل اسناد محصول/طراحی و یک پیاده‌سازی محلیِ کاتالوگ به‌همراه حداقل پنل مدیر است. برنامه با Next.js، React، TypeScript، Tailwind، NestJS، Prisma و PostgreSQL طراحی شده است؛ مسیر دمو برای توسعه از PGlite محلی استفاده می‌کند.

**تمام رکوردهای seed، قیمت‌ها، تصاویر، نام‌ها و حساب مدیر ساختگی‌اند.** انتشار یک رکورد فقط وضعیت کاتالوگ است و به‌هیچ‌وجه موجودی، امکان خرید یا رزرو را اعلام نمی‌کند. این Mission هیچ inventory، supplier، order، cart، customer، payment، shipping یا اتصال تجاری/بیرونی ندارد و آمادهٔ فروش یا production نیست.

## اجرای دمو

پیش‌نیاز: Node.js نسخهٔ 22.12 یا جدیدتر و npm. از ریشهٔ مخزن اجرا کنید:

```sh
npm install --legacy-peer-deps
npm run dev:demo
```

فرمان دمو PGlite را در `.local/pglite` (نادیده‌گرفته‌شده توسط Git) اجرا می‌کند، migration را اعمال می‌کند، دادهٔ synthetic را seed می‌کند و API و وب‌سایت را بالا می‌آورد:

- وب‌سایت فارسی: `http://localhost:3000`
- ورود/پنل مدیر: `http://localhost:3000/admin/login`
- API: `http://localhost:3001/api/v1`
- OpenAPI: `http://localhost:3001/api/docs`

حساب مدیر دمو:

- ایمیل: `catalog@example.test`
- گذرواژهٔ پیش‌فرض محلی: `local-demo-change-me`

برای تغییر مقدار پیش‌فرض، متغیر `DEMO_ADMIN_PASSWORD` را پیش از اجرای `npm run dev:demo` تنظیم کنید؛ seed حداقل ۱۲ نویسه می‌پذیرد. این گذرواژهٔ نمایشی فقط برای محیط محلی است و نباید در هیچ محیط مشترک، staging یا production استفاده شود. بستن runner با `Ctrl+C` سرویس‌ها را متوقف می‌کند؛ دادهٔ `.local/pglite` باقی می‌ماند.

## اعتبارسنجی

```sh
npm run db:validate --workspace @the-store/api
npm run db:generate --workspace @the-store/api
npm run typecheck
npm test
npm run build
```

دموی PGlite برای smoke test و دادهٔ ساختگی است، نه جایگزین آزمون روی PostgreSQL استاندارد. SQL migration با runner محلی روی PGlite اجرا شده؛ مهاجرت روی PostgreSQL واقعی در این محیط تأیید نشده است. بررسی schema/generate در Prisma، typecheck، build و unit testها با موفقیت اجرا می‌شوند.

## مرجع طراحی و تصمیم‌ها

Prototype تعاملی Mission 2 در `docs/design/prototype/{index.html,app.js,styles.css}` مرجع بصری است و دست‌نخورده نگه داشته شده است. گزارش تصمیم‌ها و محدودیت‌های کاتالوگ در [بازبینی Mission 4](docs/architecture/mission-4-catalog-review.md) و راهنمای اجرای محلی در [توسعهٔ محلی](docs/architecture/local-development.md) قرار دارد.

Taxonomy واقعی، vocabulary و provenance مشخصات، اعتبار انتشار، collision/redirect اسلاگ، حقوق/ذخیره‌سازی رسانه، نمایش مقدارهایی که به تومان کامل تقسیم نمی‌شوند، نقش‌ها و تأیید دومرحله‌ای، و محتوای واقعی کاتالوگ همچنان نیازمند تصمیم مالک‌اند. این پیاده‌سازی با دادهٔ synthetic این تصمیم‌ها را به‌جای مالک اتخاذ نمی‌کند.
