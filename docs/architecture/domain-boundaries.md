# مرزهای دامنه و ماژول‌ها

- **وضعیت:** مرزبندی Production همچنان پیشنهادی و مالک دامنه مشخص نیست؛ کد M4/5 در Nest modules محلی پیاده شده، اما boundaryها در سطح SQL/repository کاملاً enforce نشده‌اند.
- **نسخه / تاریخ:** 2.0 / 2026-12-18
- **قاعدهٔ استقلال:** ماژول، واحد مالکیت داده/رفتار است؛ به‌خودی‌خود process یا microservice مستقل نیست.

## ماژول‌ها و مالکیت

| ماژول | مسئولیت و دادهٔ مالکانه | ورودی/قرارداد نمونه | وابستگی مجاز |
|---|---|---|---|
| Identity & Access | identity، session، role/permission، credential reference، access policy | authenticate/authorize؛ identity claim | ماژول‌های مصرف‌کننده از قرارداد authorization استفاده می‌کنند؛ secret provider بیرونی در این ماژول embed نمی‌شود |
| Catalog | Brand، Category، Product، sellable SKU/variant، spec definition/value، media reference، publish state | جست‌وجو/محصول منتشرشده، snapshot مشخصات | شناسهٔ مشترک؛ به supplier و order جدول‌خوانی مستقیم ندارد |
| Pricing & Cost | price version، purchase cost، FX quote/snapshot، discount calculation (پس از policy) | quote معتبر، نسخه و زمان قیمت | SKU/market/currency contract از Catalog؛ Catalog قیمت نهایی را مالک نیست |
| Supplier & Procurement | منبع تأمین، offer mapping، source quote/snapshot، PO و دریافت مورد انتظار | refresh/confirm/allocate، PO transition، receipt event | Catalog برای شناسهٔ SKU؛ Inventory فقط با GoodsReceipt ثبت‌شده |
| Inventory | balance bucket و movement ledger فروشگاه، reservation، count/adjustment | availability، reserve/commit/release، adjustment | Order/Checkout با contract؛ Supplier snapshot هرگز input مستقیم balance نیست |
| Cart & Checkout & Orders | cart، checkout quote، order state، line/address/price snapshots | create/refresh/cancel command، order query | Application orchestration از Catalog/Pricing/Inventory؛ Payment status از event/contract |
| Payments & Reconciliation | payment attempt، provider reference، callback verification، refund request/result، settlement match | initiate/verify/reconcile/refund | آداپتر PSP فقط از این ماژول؛ نتیجهٔ تأییدشده را به Order از event اعلام می‌کند |
| Fulfillment & After-sales | package/shipment, carrier event، cancellation/return/warranty case و state مستقل | handoff/track/return request | Order snapshot و provider adapter؛ درخواست مرجوعی خودش refund یا restock نمی‌کند |
| Customer | profile، address book، notification preference و consent record | profile/address access بر اساس مالکیت | Identity claim؛ Order از دادهٔ مجاز snapshot می‌گیرد |
| Content | policy page، FAQ/article، locale, version/effective time، publication | published page query؛ draft review | Catalog identity برای product content؛ تنها محتوای مصوب عمومی می‌شود |
| Notifications | outbox consumer، template/dispatch result، delivery attempt | event → notification intent | مصرف eventهای ماژول‌ها؛ consent/transactional policy را دور نمی‌زند |
| Reporting & Analytics | projectionهای گزارش و event aggregate کمینه | read-only query/export مجاز | مصرف event/نسخه‌های fact؛ منبع truth تراکنشی نیست |
| Audit | append-only record برای actor/action/target/before-after/reason | audit event | cross-cutting contract؛ دسترسی نوشتن از action حساس و دسترسی خواندن محدود |
| Shared Kernel | شناسه، `Money`، clock/UTC، locale و error types کوچک | type/value object | بدون business rule، persistence عمومی، یا utility-monolith |

هیچ ماژول marketplace، seller-account، چندفروشنده یا vendor portal در v1 نیست.

## گراف مجاز

[نمودار وابستگی ماژول‌ها](diagrams/module-dependencies.md) گراف سطح کد را نشان می‌دهد. اصل‌ها:

1. domain module فقط از **public application contract** ماژول دیگر استفاده کند؛ package-private/ORM entity/table import از مرز دیگر ممنوع.
2. دادهٔ یک ماژول فقط با command/query contract همان مالک تغییر کند. Repository خام یا update مستقیم cross-module ممنوع.
3. application orchestration مجاز است چند contract را به‌ترتیب فراخوانی کند؛ domain modelها یکدیگر را import نکنند.
4. eventها برای پیامدهای ناهمزمان/غیربحرانی‌اند؛ برای تصمیم تراکنشی (مانند ایجاد رزرو) contract sync یا transaction تعریف شود. event نباید ادعای exactly-once داشته باشد؛ consumer idempotent است.
5. مرجع ارتباط cross-module پایگاه shared می‌تواند FK محدود برای شناسهٔ پایدار داشته باشد؛ FK جای قرارداد/authorization نیست. snapshot مستقل از FK زنده نگه‌داری می‌شود.
6. ماژول با schema/namespace و migration مالکانه تفکیک می‌شود، حتی اگر ابتدا DB فیزیکی مشترک باشد.

## جریان‌های دامنه

- **نمایش عمومی:** Web → Catalog read → Pricing read/quote (در صورت معتبر بودن)؛ نشان stock از Inventory/source policy می‌آید و age/source را حفظ می‌کند.
- **ثبت سفارش آینده:** Checkout application → snapshot منتشرشدهٔ Catalog + PriceQuote → Inventory reserve اتمی → Order snapshots → Payment attempt. اگر یک قدم شکست بخورد، عملیات جبرانی idempotent تعریف می‌شود؛ کل زنجیره transaction بین provider/DB فرض نمی‌شود.
- **تأمین:** Supplier snapshot/confirmation → PO → GoodsReceipt و بازرسی → Inventory movement برای مقدار پذیرفته‌شده. هر مرحله منبع/actor/زمان مستقل دارد.
- **پرداخت و اعلان:** provider callback → Payment verify/reconcile → event/outbox → Order state/notification. callback ناامن یا تکراری state را دوبار تغییر نمی‌دهد.
- **گزارش:** domain event/read model؛ export حساس با permission و audit.

## Cross-cutting policy

`Clock` injectable در تست، UTC timestamp، correlation ID، validation، audit, authorization, idempotency, localization, redaction و error taxonomy باید قراردادهای کوچک مشترک باشند. از یک جدول/سرویس `Common` که مالکیت domain را می‌بلعد پرهیز شود.

## معیار استخراج ماژول به سرویس مستقل

Microservice فقط با شواهد اندازه‌گیری‌شدهٔ نیاز به scale متفاوت، boundary تیمی، استقلال release، blast radius یا SLA مطرح شود؛ مالک داده، API/event contract، migration، observability/on-call، بودجه و سازوکار consistency باید پیش از extraction تعیین شوند. نبود این شواهد، دلیل کافی برای microservices نیست.

## وضعیت پیاده‌سازی local M4/5

- `AuthModule`, `CatalogModule`, `SupplierModule` و `InventoryModule` در `apps/api` ثبت شده‌اند؛ Catalog برای public availability به `AvailabilityService` تکیه می‌کند.
- Purchase cost/history داخل دامنهٔ Supplier نگهداری می‌شود؛ M5 ماژول مستقل FX/Pricing، Procurement/PO، Cart/Checkout/Orders، Payments، Customer، Fulfillment، Notifications، worker/outbox یا Reporting نساخته است.
- Supplier/Inventory/Catalog از Prisma client مشترک استفاده می‌کنند؛ این code organization به‌تنهایی مانع read/write مستقیم بین ماژول‌ها یا مرزهای DB جدا نیست. Audit helper روی transactionهای حساس مشترک است.
- رزرو موجودی فعلی فقط شمارندهٔ مدیریتی ledger است، نه `INVENTORY_RESERVATION` سفارش. `SupplierSourceAdapter` نیز interface خالی آینده است.

## بازها

مالک/تیم، زبان/stack production، ownership/enforcement فنی، میزان و workflow تیم admin، approval دوگانه، تعریف tax/return، ساختار market/tenant در آینده و سطح transaction هنوز بسته نیستند؛ به D-02، D-17…D-25 و ADRهای [معماری](adr/README.md) ارجاع دهید.
