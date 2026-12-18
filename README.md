# فروشگاه لپ‌تاپ — کاتالوگ و پنل آزمایشی Mission 5

این مخزن اسناد محصول/طراحی و پیاده‌سازی محلی Missionهای 4 و 5 را دارد: کاتالوگ فارسی، پنل تأمین‌کننده، ثبت هزینهٔ خرید، گزارش موجودی تأمین‌کننده، ledger موجودی فیزیکی، مغایرت، تازگی و هشدار مدیریتی. برنامه با Next.js، React، TypeScript، NestJS، Prisma و PostgreSQL طراحی شده؛ مسیر دمو توسعه از PGlite محلی استفاده می‌کند.

**تمام داده‌های seed، قیمت‌ها، تصویرها، نام‌ها و حساب مدیر ساختگی‌اند.** Seed فقط کاتالوگ synthetic را می‌سازد؛ هیچ Supplier، offer، هزینه، snapshot یا موجودی انبار seed نمی‌شود. هر داده‌ای که مدیر محلی وارد کند، به خودی خود stock واقعی یا اتصال supplier نیست. انتشار کاتالوگ موجودی/قابلیت خرید نیست؛ API عمومی فقط وضعیت کلی را می‌دهد و در نبود موجودی فیزیکی یا منبع supplier تازه و صریحاً مجاز، `UNKNOWN` برمی‌گرداند.

Mission 5 هیچ supplier واقعی، import/sync، سفارش، سبد، مشتری، پرداخت، ارسال، پیامک/ایمیل/Telegram، webhook یا سرویس بیرونی ندارد. هزینه/تماس تجاری فقط از API محافظت‌شدهٔ مدیر قابل مشاهده است. پروژه آمادهٔ فروش، Production یا استفاده از stock واقعی نیست.

## اجرای دمو

پیش‌نیاز: Node.js نسخهٔ 22.12 یا جدیدتر و npm. از ریشهٔ مخزن اجرا کنید:

```sh
npm install --legacy-peer-deps
npm run dev:demo
```

فرمان دمو PGlite را در `.local/pglite` (نادیده‌گرفته‌شده توسط Git) اجرا می‌کند، migration را اعمال می‌کند، دادهٔ synthetic را seed می‌کند و API و وب‌سایت را بالا می‌آورد:

- وب‌سایت فارسی: `http://localhost:3000`
- ورود مدیر: `http://localhost:3000/admin/login`
- کاتالوگ مدیر: `http://localhost:3000/admin/catalog`
- تأمین‌کنندگان: `http://localhost:3000/admin/suppliers`
- موجودی/مغایرت/هشدار: `http://localhost:3000/admin/inventory`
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

Taxonomy واقعی، vocabulary و provenance مشخصات، حقوق رسانه، نمایش قیمت‌هایی که به تومان کامل تقسیم نمی‌شوند، تخصیص role، TTL، safety stock، سیاست فروش از supplier، تأیید دومرحله‌ای، retention و محتوای واقعی همچنان نیازمند تصمیم مالک‌اند. TTL پیش‌فرض unset و supplier orderability خاموش است؛ این safe defaults مصوبهٔ تجاری نیستند. راهنمای محلی در [عملیات تأمین/موجودی](docs/operations/supplier-inventory.md)، معماری در [فهرست اسناد](docs/architecture/README.md) و ADRهای Mission 5 در `docs/architecture/adr/` است.
