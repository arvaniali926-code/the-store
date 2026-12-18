# نمای کلان معماری

- **وضعیت:** معماری production همچنان پیشنهادی؛ catalog/admin supplier/inventory بخشی در M4/5 به‌صورت local demo پیاده شده‌اند، نه production.
- **نسخه / تاریخ:** 2.0 / 2026-12-18
- **مبنا:** `docs/product/TECHNICAL_REQUIREMENTS.md` و `docs/product/OPEN_DECISIONS.md`؛ Mission 2 prototype مرجع طراحی باقی می‌ماند؛ جزئیات کد محلی در [توسعهٔ محلی](local-development.md) و [فهرست معماری و تحویل M4/5](README.md) آمده است.

## هدف و اصول

سامانهٔ آینده برای فروشگاه اختصاصی و تک‌مالک است: کاتالوگ و storefront عمومی، پنل داخلی، سفارش و عملیات مرتبط؛ **نه marketplace**. پیشنهاد معماری، یک modular monolith با مرز دامنه‌ای سخت و یک پایگاه PostgreSQL تراکنشی است. Web، API و worker می‌توانند artifact و process جدا برای نیاز اجرایی داشته باشند، اما در نسخهٔ آغازین یک codebase و مدل دامنهٔ واحد دارند؛ این جدایی process به‌معنای microservice یا مالکیت مستقل داده نیست.

اصول: ساده‌ترین استقرار امن؛ مالکیت روشن داده؛ transaction برای پول/رزرو؛ adapter برای provider؛ read/write contract بین ماژول‌ها؛ fail-closed برای دادهٔ stale؛ اجرای web بدون وابستگی به سرویس خارجی غیرضروری؛ قابلیت جداکردن فقط پس از شواهد.

## نمودارهای مرجع

- [System context و containerها](diagrams/context.md)
- [مرزهای ماژول و وابستگی](diagrams/module-dependencies.md)
- [استقرار منطقی](diagrams/deployment.md)
- [جریان سفارش و پرداخت](diagrams/order-lifecycle.md)

## زمینه و بازیگران

- مشتری ناشناس: جست‌وجو، مشاهده و در آینده آغاز checkout.
- مشتری احرازشده (اگر مالک روش ورود/guest را تصویب کند): سفارش/آدرس خود را می‌بیند؛ کنترل مالکیت سمت server الزامی است.
- نقش‌های داخلیِ محدود: کاتالوگ، تأمین، انبار، پشتیبانی/سفارش، مالی، محتوا و مالک؛ نقش نهایی و تفکیک وظایف باز است.
- سرویس‌دهنده‌های بیرونی احتمالی: پرداخت، پیامک/ایمیل، حمل، تأمین و object storage؛ **هیچ‌کدام انتخاب یا متصل نشده‌اند**.

## اجزای منطقی پیشنهادی

| جزء | نقش | مالکیت و محدودیت |
|---|---|---|
| Web storefront/admin | SSR/رندر عمومی، صفحات RTL و UI؛ می‌تواند یک برنامهٔ web با routeهای مشتری/مدیر باشد | هیچ منطق قطعی پول، مجوز یا موجودی را به browser واگذار نکند؛ سبک بصری Mission 2 حفظ شود و componentها در آینده مستقل پیاده شوند |
| API modular monolith | قرارداد REST نسخه‌دار؛ orchestration و ماژول‌های دامنه | مرجع تصمیم برای قیمت/stock/order؛ هر ماژول دادهٔ خود را مالک است |
| Background worker | کارهای retryable مثل outbox، رسانه و بعداً sync/expiry | همان codebase و قراردادها؛ بدون عملیات تکراری، idempotency و حد retry |
| PostgreSQL | مرجع تراکنشی، constraints و تاریخچه | فقط منبع حقیقت برای موجودی خود فروشگاه، سفارش و ledger تعریف‌شده؛ supplier snapshot مستقل |
| Queue/cache (اختیاری) | تسریع یا پردازش پس‌زمینه | Redis انتخاب نشده؛ cache هرگز مرجع قیمت/موجودی/پرداخت نیست |
| Object storage | رسانهٔ عمومی و اسناد خصوصی با سیاست جدا | provider، محل داده، retention و دسترسی باز هستند؛ filesystem فقط برای توسعهٔ محلی |
| Provider adapters | ترجمهٔ قرارداد داخلی به PSP/SMS/carrier/supplier | sandbox/mock در تست؛ کلید و credential هرگز به web/client یا Git داده نمی‌شود |

## درخواست‌ها و سازگاری

**کشف محصول:** مرورگر → Web → APIهای خواندن کاتالوگ/قیمت → PostgreSQL یا cache امن برای محتوای کم‌تغییر. جست‌وجو می‌تواند ابتدا PostgreSQL FTS باشد؛ دادهٔ index شده برای خرید قطعی مرجع نیست.

**Checkout آینده:** API بازاعتبارسنجی محصول/قیمت و منبع؛ transaction برای ایجاد quote/order و رزرو on-hand؛ snapshot پایدار؛ پردازش پرداخت جداگانه؛ callback فقط پس از verify server-to-server و idempotency؛ رخدادهای بعدی از outbox/worker. زمان پاسخ provider داخل transaction پایگاه داده نگه داشته نمی‌شود. ترتیب جزئی در [چرخهٔ سفارش](diagrams/order-lifecycle.md) است.

Browser باید فقط URL نسبی/same-origin مصرف کند؛ reverse proxy یا web server مسیر API را به backend هدایت می‌کند. آدرس `localhost` یا hostname داخلی backend در client قابل استفاده نیست. طراحی proxy/SSR وابسته به stack و hosting منتخب است.

## قواعد اعتماد و داده

- TLS در مسیرهای بیرونی؛ production secrets از secret manager/environment امن، نه در repository یا image.
- DB private؛ فقط processهای مجاز شبکهٔ داخلی به آن دسترسی داشته باشند. local scaffold تنها روی loopback است.
- جریان خطا برای payment/stock unknown هرگز به success فرضی تبدیل نشود.
- سفارش snapshot محصول، price/currency/unit، هزینه/تخفیف مصوب، آدرس، حمل و متن/ضمانت زمان خرید را نگه دارد.
- audit مستقل و محدود به حذف؛ structured logs فاقد PII/secret.
- محیط‌ها و داده‌ها جدا؛ staging فقط مصنوعی یا sandbox پس از approval.

## تصمیم‌های نیازمند مالک

Stack و مهارت تیم (D-24)، بودجه و هزینه (D-02)، روش/محدوده فروش و تأمین (D-03…D-06)، واحد ledger/قواعد تومان و مالی (D-08/D-07/D-09)، identity و guest (D-12…D-14)، PSP/carrier/provider (D-10…D-16)، قانونی/حریم خصوصی (D-17…D-20)، میزبان/محل داده/backup (D-25)، SLA/ظرفیت/analytics (D-27/D-29) باز هستند. [ثبت تصمیم‌ها](decision-register.md) و ADRها پیشنهاد فنی را از این approvalها جدا می‌کنند.

## وضعیت اجرا و مرز این تحویل

Mission 4/5 در repository یک storefront فارسی، کاتالوگ/مدیریت کاتالوگ، نشست مدیر و API، مدیریت دستی supplier/category/offer و cost history، snapshot دستی و review، موجودی فیزیکی و ledger، discrepancy/policy/alert rules، و availability عمومی fail-closed را پیاده کرده‌اند. Schema و migration محلی در `apps/api/prisma` هستند؛ demo از PGlite استفاده می‌کند و seed فقط دادهٔ کاتالوگ synthetic می‌سازد.

این اجرا، معماری Production یا تأیید تجاری محسوب نمی‌شود: supplier sync/client/credential، worker/outbox، cart/order/customer/payment/shipping، notification بیرونی، deploy/CI/backup، و PostgreSQL واقعی در این تحویل وجود یا آزمون ندارند. `SupplierSourceAdapter` فقط یک interface آینده است؛ هیچ page/app migration یا CRUDی در Mission 3 انجام نشده، اما Missionهای 4/5 آن را جداگانه افزوده‌اند. Prototype طراحی Mission 2 دست‌نخورده می‌ماند.
