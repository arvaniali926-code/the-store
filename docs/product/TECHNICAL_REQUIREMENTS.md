# نیازمندی‌های فنی و معماری پیشنهادی

- **وضعیت:** معماری مرجع برای بازبینی؛ انتخاب فناوری، میزبانی و سرویس با مالک/تیم فنی است.
- **نسخه / تاریخ:** 1.0 / 2026-12-18
- **قید:** فقط تحلیل؛ در این مأموریت کد محصول، پرداخت زنده، اتصال تأمین‌کننده یا سرویس پولی ساخته نمی‌شود.

## 1. تصمیم معماری پیشنهادی

برای نسخه نخست یک **مونولیت ماژولار API-first** با یک پایگاه داده رابطه‌ای تراکنشی، یک worker پس‌زمینه و مرزهای روشن برای اتصال‌های بیرونی پیشنهاد می‌شود. وب‌سایت و پنل مدیریت می‌توانند در یک برنامه یا دو برنامه هم‌خانواده منتشر شوند، ولی منطق سفارش، قیمت، موجودی، پرداخت و دسترسی باید در backend مرجع واحد باقی بماند. توسعه به سرویس مستقل فقط وقتی رخ دهد که مقیاس، مالکیت تیم، نیاز دسترس‌پذیری یا چرخه انتشار مستقل آن را توجیه کند.

### نمای منطقی

```text
مرورگر مشتری / مدیر
        │ HTTPS
CDN/WAF / Reverse proxy (طبق میزبان انتخابی)
        │
Web SSR/Frontend + API client
        │ REST با نسخه و قرارداد روشن
Backend modular monolith ───── Worker/Job queue
        │                       ├─ اعلان‌ها
        │                       ├─ استعلام/همگام‌سازی تأمین
        │                       ├─ انقضای رزرو و تطبیق پرداخت
        │                       └─ گزارش/تصویر/کارهای زمان‌بر
        ├─ PostgreSQL (منبع حقیقت تراکنشی)
        ├─ Redis (cache/limiter/queue اختیاری)
        ├─ Object storage (تصاویر و اسناد)
        └─ Adapter interfaces
             ├─ درگاه پرداخت (انتخاب‌نشده)
             ├─ پیامک/ایمیل
             ├─ شرکت حمل
             └─ تأمین‌کننده (دستی در شروع؛ API در صورت توافق)
```

مرزهای محیط توسعه، آزمون، staging و production از هم جدا باشند. اتصال‌ها ابتدا با stub/sandbox قراردادسنجی شوند؛ هیچ محیطی نباید با token/اطلاعات واقعی از مخزن یا سند تغذیه شود.

## 2. گزینه‌ها و موازنه‌ها

| حوزه | پیشنهاد آغازین | جایگزین و موازنه | تصمیمی که هنوز لازم است |
|---|---|---|---|
| Frontend | چارچوب React/TypeScript با SSR/SSG برای صفحات عمومی (برای نمونه Next.js یا معادل)؛ RTL و SEO در اولویت | Vue/Nuxt، یا SSR سنتی؛ انتخاب بر اساس توان تیم، hosting و نگهداشت. SPA خالص ساده‌تر در تعاملات اما SEO/بار اولیه را دشوارتر می‌کند | مهارت تیم، نیاز SSR، نسخه Node/runtime و هزینه hosting |
| Backend | لایه دامنه در یک سرویس ماژولار با REST؛ TypeScript/NestJS گزینه هم‌زبان با فرانت است | Laravel/PHP، Django/Python، .NET یا JVM می‌توانند برای تیم باتجربه ساده‌تر/قوی‌تر باشند؛ انتخاب زبان به‌تنهایی معماری را تعیین نمی‌کند | زبان، مهارت، عملیات، کتابخانه‌های لازم و پشتیبانی طولانی‌مدت |
| پایگاه داده | PostgreSQL برای تراکنش/قیود/گزارش و داده رابطه‌ای | سرویس SQL مدیریت‌شده اگر در دسترس و از نظر نگهداری مقرون‌به‌صرفه باشد؛ NoSQL پایگاه اصلی مناسبی برای سفارش/موجودی رابطه‌ای نیست | محل، پشتیبان، replication، هزینه/قانون |
| Cache | Redis اختیاری برای cache، محدودسازی و queue، نه منبع پول/stock | شروع بدون Redis و استفاده از DB/queue سبک می‌تواند پیچیدگی را کم کند | بار/نیاز به worker و قابلیت‌های میزبان |
| Search | full-text و indexهای PostgreSQL در آغاز؛ ایندکس‌ساز جست‌وجو در صورت رشد | OpenSearch/Elasticsearch یا موتور سبک جست‌وجو امکانات رتبه‌بندی بهتر دارد ولی عملیات/هزینه/سازگاری فارسی می‌آورد | حجم SKU، کیفیت جست‌وجوی فارسی، latency و هزینه |
| فایل | object storage سازگار با S3 و CDN، با نام‌های غیرقابل حدس و دسترسی کنترل‌شده | ذخیره محلی ساده برای نمونه اولیه است، اما backup/گسترش دشوارتر | سرویس، محل داده، نگهداری و حد فایل |
| Background jobs | queue پایدار با retry محدود، DLQ/صف شکست و idempotency | زمان‌بند DB/صف ساده برای حجم کم؛ broker سنگین در ابتدا لازم نیست | حجم پیام/پشتیبانی میزبان |

انتخاب نهایی فناوری باید همراه نتیجه prototype کوچکِ RTL، فارسی‌سازی جست‌وجو، آپلود تصویر، ثبت تراکنشی و deployment آزمایشی باشد؛ این سند stack را تثبیت نمی‌کند.

## 3. مرزهای دامنه در مونولیت

1. **Identity & Access:** کاربر، نشست، OTP/بازیابی، نقش/مجوز و audit.
2. **Catalog:** برند، دسته، محصول/variant/SKU، ویژگی فنی، رسانه، محتوای محصول و وضعیت انتشار.
3. **Pricing & Cost:** قیمت فروش نسخه‌دار، قیمت خرید، FX snapshot، هزینه‌های تخصیصی و قواعد تخفیف.
4. **Supplier & Procurement:** تأمین‌کننده، پیشنهاد، snapshot قیمت/stock، quote/refresh، PO، دریافت و مغایرت.
5. **Inventory:** on-hand، quarantine، reservation، safety stock، inbound و movement ledger.
6. **Cart & Order:** سبد، quote checkout، snapshot قیمت/آدرس/ارسال، state machine سفارش.
7. **Payment & Reconciliation:** intent، callback/inquiry، settlement reference، refund و تطبیق.
8. **Fulfillment & After-sales:** بسته، carrier event، تحویل، لغو/مرجوعی و warranty case.
9. **Customer & Content:** پروفایل، address book، preferences، CMS، FAQ، مقاله و review.
10. **Notifications & Analytics:** رخدادهای کمینه، صف اعلان، ترجیح و گزارش.

هر ماژول API داخلی/قرارداد مشخص دارد؛ در نسخه اول هرکدام لزوماً repository یا سرویس جدا نیستند. ماژول مالی/موجودی مالک داده خودش است؛ تغییر مستقیم جدول از پنل/ماژول دیگر ممنوع.

## 4. پایگاه داده و مدل اطلاعاتی

### موجودیت‌های کلیدی پیشنهادی

`Product`, `ProductVariant/SKU`, `Brand`, `Category`, `SpecificationDefinition`, `ProductSpecification`, `MediaAsset`, `Supplier`, `SupplierOffer`, `SupplierInventorySnapshot`, `SupplierQuote`, `PurchaseOrder`, `PurchaseOrderLine`, `GoodsReceipt`, `InventoryMovement`, `StockReservation`, `PriceVersion`, `CostEntry`, `ExchangeRateSnapshot`, `Customer`, `Address`, `Cart`, `Order`, `OrderLineSnapshot`, `PaymentAttempt`, `Refund`, `Shipment`, `ReturnRequest`, `WarrantyCase`, `Review`, `Coupon`, `ContentPage`, `Role`, `Permission`, `AuditEvent`.

- شناسه داخلی مستقل از SKU/شماره Part باشد؛ SKU/کدهای بیرونی یکتا/قابل تکرار طبق دامنه با منبع نگهداری شوند.
- سفارش و خط سفارش snapshot مدل، مشخصات اصلی، قیمت، واحد، ارز، تخفیف، آدرس و ضمانت زمان خرید را نگه دارند؛ تغییر محصول آینده سفارش را عوض نکند.
- قید یکتایی و foreign key برای روابط حیاتی؛ soft delete فقط جایی که نگهداری تاریخچه لازم است؛ حذف فیزیکی داده مالی/رویداد بدون سیاست مجاز نیست.
- داده‌های زمانی UTC ذخیره و در locale نمایش داده شوند؛ timestamp منبع تأمین و timestamp دریافت جدا هستند.
- migration نسخه‌دار، برنامه rollback/expand-contract، backup و آزمون restore پیش از تولید لازم است.

## 5. پول، قیمت و چندارزی

- نوع عددی مالی `FLOAT/DOUBLE` نباشد. پیشنهاد پایه: `amount_minor` از نوع عدد صحیح 64-bit یا `NUMERIC(...,0)` برای مبالغ هر currency، همراه `currency_code` و exponent/واحد تعریف‌شده و نسخه‌دار. منفی/سقف و overflow اعتبارسنجی شود.
- برای دفتر داخلی بازار ایران، گزینه پیشنهادی `IRR` و مبلغ صحیح ریال است. در UI تومان: `toman = rial / 10` فقط در تابع/adapter صریح؛ `rial = toman × 10` هنگام ورود/ثبت. سیاست برای مبلغ غیرقابل تقسیم بر 10 تعریف شود؛ گردکردن پنهان ممنوع.
- در صورت انتخاب ذخیره مبلغ فروش به واحد تومان، واحد ذخیره باید صریحاً `TOMAN` باشد و در هر adapter، گزارش و API شناسه واحد روشن باشد؛ این گزینه با دفتر `IRR` مخلوط نمی‌شود.
- ارز خارجی تأمین‌کننده با کد ارز و دقت واحد همان ارز ذخیره شود؛ نرخ تبدیل به‌صورت decimal ثابت پر‌دقت یا numerator/denominator، با منبع/زمان/کارمزد و قاعده گردکردن ثبت شود. نرخ تازه هیچ‌گاه به‌صورت ضمنی نرخ خرید قبلی را تغییر ندهد.
- مبلغ درخواست درگاه، مبلغ سفارش و برگشت وجه باید همان واحدی را ذکر کنند که قرارداد درگاه تعریف کرده؛ adapter تبدیل صریح، آزمون round-trip و آزمون مرزی دارد.
- API و log، مبلغ را به‌شکل عددی همراه کد ارز/واحد برگردانند؛ رشته format‌شده فارسی فقط لایه نمایش است.

## 6. موجودی و سازگاری تراکنش

- DB مرجع اتمی برای موجودی خود فروشگاه است. `on_hand`, `quarantined`, `reserved`, `safety_stock` از هم جدا و movementها append-only/قابل ممیزی باشند.
- قفل ردیف، optimistic version یا مکانیزم تراکنشی مناسب هنگام reserve استفاده شود؛ قید کمینه صفر/عدم oversell محافظت ثانویه است.
- سبد، موجودی را رزرو نمی‌کند. رزرو ایجادشده در checkout دارای TTL، order reference و transition روشن است؛ پرداخت موفق رزرو را به تخصیص سفارش تبدیل می‌کند، لغو/انقضا آن را آزاد می‌کند، ارسال on-hand را کاهش می‌دهد.
- تأمین‌کننده snapshot مستقل دارد. پاسخ معتبر quote در transaction order ذخیره می‌شود و مقدار vendor به `on_hand` تبدیل نمی‌شود.
- رویداد بین DB و queue با الگوی transactional outbox یا راهکار هم‌ارز تحویل قابل اتکا داشته باشد؛ ارسال ایمیل/پیامک داخل تراکنش خرید نباید DB را قفل کند.

## 7. API و قراردادهای بیرونی

- REST نسخه‌دار و مستند با OpenAPI پیشنهاد می‌شود؛ resourceها و transitionهای دامنه تعریف شوند، نه endpointهای مبهم و عمومی.
- احراز هویت و مجوز هر درخواست سمت سرور؛ pagination، فیلتر allowlist، schema validation، محدودیت body، error code ثابت و correlation ID.
- عملیات ساخت سفارش، پرداخت، callback، refund، ورود/خروج موجودی و job با idempotency key و unique reference محافظت شوند.
- API adapter برای PSP/SMS/shipping/supplier شامل timeout، retry محدود، خطاهای استاندارد، صحت‌سنجی امضا/منبع، sandbox و قابلیت disable/fallback است. نسخه API provider در قرارداد ثبت شود.
- Webhook امضا/توکن و timestamp/replay check، ثبت payload کمینه و پاکسازی PII؛ درخواست از browser هرگز مدرک قطعی پرداخت نیست.
- Webhook خروجی/رویداد مشتری در نسخه اول ضروری نیست؛ اگر بعداً افزوده شد، امضا و retry/idempotency نیاز دارد.

## 8. احراز هویت و مجوز

- هویت مشتری می‌تواند OTP تلفن، ایمیل/رمز یا ترکیب مصوب باشد؛ API نباید به یک provider SMS hard-code شود.
- مدیر از مخزن/realm جدا یا policy جدا، MFA و دسترسی کمینه استفاده کند. نقش‌ها شامل مالک/مدیر، کاتالوگ، تأمین، انبار، سفارش/پشتیبانی، مالی و محتوا باشند؛ مالک می‌تواند ترکیب کند اما audit بماند.
- session و refresh/revoke امن، بازیابی محدود و پاسخ عمومی؛ RBAC باید با کنترل مالکیت سفارش و حریم داده تکمیل شود.
- OIDC/IdP مدیریت‌شده گزینه کاهش بار عملیاتی است؛ وابستگی، هزینه، محل داده و دسترسی باید بررسی شود. خودمیزبانی کنترل بیشتر اما مسئولیت امنیت/نگهداری بیشتر دارد.

## 9. Cache و موتور جست‌وجو

- cache برای home blocks، taxonomy و metadata کم‌تغییر مناسب است؛ cache key شامل locale/market/currency است.
- قیمت/تخفیف/stock status TTL کوتاه یا invalidation دقیق دارد؛ checkout مجدداً منبع مرجع را می‌خواند. cache miss/خرابی مانع محاسبه صحیح نشود.
- شروع با Postgres FTS/ایندکس ساختاریافته هزینه عملیاتی را کم می‌کند. نیاز به موتور مستقل پس از سنجش فارسی، stemming/نیم‌فاصله، typo tolerance، حجم SKU و p95 تصمیم‌گیری می‌شود.
- موتور جست‌وجو فقط سند کاتالوگ را نگه می‌دارد؛ قیمت و موجودی حساس از منبع تراکنشی/سرویس domain نهایی می‌شوند. ایندکس eventual-consistent است و UI وضعیت کهنه/نامعلوم را رعایت می‌کند.

## 10. ذخیره‌سازی رسانه

تصاویر محصول، اسناد دریافت/گارانتی و مستندات سفارش کلاس دسترسی و retention متفاوت دارند. تصاویر عمومی از مسیر CDN و rendition چنداندازه؛ اسناد خصوصی با URL کوتاه‌عمر/احراز هویت. محدودیت نوع/MIME/حجم/ابعاد، حذف metadata حساس، scan و backup مستند. نام فایل کاربر نباید مسیر/URL را کنترل کند. رسانه محصول فقط پس از تطبیق با SKU منتشر شود.

## 11. Logging, monitoring, jobs و گزارش

- structured logs، metrics و traces بر اساس [NON_FUNCTIONAL_REQUIREMENTS.md](NON_FUNCTIONAL_REQUIREMENTS.md)، بدون secret/PII خام.
- داشبوردهای فنی (latency, 5xx, DB, queue, storage) و عملیاتی (stale stock, reconciliation, failed payment, late PO) جدا ولی پیوندپذیر باشند.
- workerهای زمان‌بندی‌شده برای انقضای رزرو، بررسی stale، اعلان، sync تأمین، thumbnail، گزارش؛ هر job دارای retry cap، backoff، idempotency، dead-letter و ابزار مشاهده/اجرای مجدد مجاز است.
- تحلیل فروش از گزارش‌های transactional جدا/تعریف‌شده؛ export فقط نقش‌محور، watermark/ثبت فعالیت و PII کمینه.

## 12. Deployment، CI/CD و پشتیبان

- محیط‌های dev/test/staging/prod مجزا و configuration-driven؛ secrets از secret manager/تنظیم محیط امن، نه از repository.
- CI: lint/format/type-check، unit/integration، API contract، SAST/dependency scan، build و E2E smoke؛ deploy production نیازمند تأیید/قواعد branch و rollback.
- Deploy قابل تکرار با container یا پلتفرم مدیریت‌شده؛ health/readiness check، migration سازگار، graceful shutdown، blue/green یا canary در صورت پشتیبانی، rollback مستند.
- DB پشتیبان رمزگذاری‌شده، backup خارج از دامنه خرابی، restore تمرینی و RPO/RTO مصوب.
- CDN/WAF/DNS/TLS/availability, hosting geography و محدودیت شبکه در ایران نیازمند ارزیابی فعلی مالک/فروشنده؛ هیچ provider انتخاب نشده است.

## 13. تست خودکار

- **Unit:** محاسبات پول/تبدیل ریال-تومان، حاشیه، تخفیف، state transition، reserve/release.
- **Integration:** transaction/locking DB، adapterهای mock، job retries، RBAC و audit.
- **Contract:** درگاه، پیامک، حمل و تأمین با schema/fixture؛ sandbox بعداً و بدون پرداخت واقعی در مأموریت حاضر.
- **E2E:** جست‌وجو تا سفارش، callback تکراری، timeout، لغو/refund، سفارش تأمین‌شونده، انقضای stock snapshot، مدیر کاتالوگ و دریافت PO.
- **کیفیت:** RTL/i18n، browser matrix، WCAG، load، security DAST، restore، backup، accessibility.
- آزمون مالی از اعداد حدی، precision، عدم تقسیم بر صفر، تبدیل با round-trip و overflow؛ همه ورودی‌ها شامل واحد صریح.

## 14. چندزبانه، چندبازاره و برند پیکربندی‌پذیر

- `locale`، `market`، `currency`، `display_unit`، `tax_profile`، `shipping_zone` و `payment_methods` مفاهیم جدا باشند؛ از یک فیلد «کشور» برای همه کاربردها استفاده نشود.
- ترجمه مشخصات/محتوا به locale جدا و fallback تعریف‌شده؛ داده فنی استاندارد از برچسب محلی مستقل باشد.
- قیمت می‌تواند برای هر بازار override یا از ارز پایه با FX نسخه‌دار ساخته شود؛ قیمت محلی ذخیره‌شده از نرخ لحظه‌ای مبهم‌ترجیح دارد مگر مالک مدل دیگری تصویب کند.
- نام فروشگاه، لوگو، تماس، لوگوی روش پرداخت/مجوز، قالب سیاست و محتوای home در تنظیمات tenant/store profile قرار گیرند؛ برند در نام schema، route ثابت یا کد سخت نشود.
- تنظیمات ایران (RTL/تومان/آدرس/PSP) در لایه market config/adapter باشند تا بازار بعدی قواعد مستقل داشته باشد.

## 15. محدودیت‌ها و تصمیم‌های باز فنی

تیم و مهارت، بودجه، حجم اولیه/رشد، میزبانی و محل داده، انتخاب stack، providerهای SMS/درگاه/حمل، نیاز search مستقل، سطح SLA، مقررات نگهداری داده، امکان IdP مدیریت‌شده و الگوی release نامعلوم‌اند. آن‌ها در [OPEN_DECISIONS.md](OPEN_DECISIONS.md) ثبت شده‌اند. هیچ انتخابی در این سند پیکربندی production یا مجوز خرید ایجاد نمی‌کند.