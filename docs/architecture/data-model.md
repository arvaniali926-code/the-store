# مدل دادهٔ مفهومی و قواعد ذخیره‌سازی

- **وضعیت:** ERD و قواعد پیشنهادی؛ schema، migration و دادهٔ واقعی ایجاد نشده‌اند.
- **نسخه / تاریخ:** 1.0 / 2026-12-18
- **منبع مرجع:** [نمودار ERD](diagrams/erd.md)، [تأمین و موجودی](inventory-and-supply.md)، [پول و قیمت](money-and-pricing.md).

## تصمیم‌های مدل‌سازی

- شناسهٔ داخلی پایدار (UUID/شناسهٔ DB) از SKU، Part Number، شمارهٔ سفارش انسانی و reference provider جداست.
- `Product` خانوادهٔ معرفی است؛ هر پیکربندی قابل فروش یک `ProductVariant/SKU` مستقل، با وضعیت انتشار/فعال و شناسهٔ سازندهٔ خودش است. variant اشتباه نباید با عنوان عمومی خانواده قابل سفارش باشد.
- مشخصات فنی دارای definition/type/unit/locale و provenance است؛ `unknown` با نبود/وضعیت داده نشان داده می‌شود، نه صفر یا مقدار حدسی. JSONB برای attributeهای واقعاً متغیر فقط همراه schema version و validation؛ کل مدل در JSON blob ذخیره نشود.
- تاریخچهٔ price، cost، FX، supplier quote، inventory movement، payment/return، policy content و audit نسخه‌دار و append-oriented است.
- سفارش پس از ثبت به دادهٔ زندهٔ محصول، قیمت، آدرس یا متن سیاست وابسته نمی‌ماند. snapshot لازم باید داخل transaction ایجاد سفارش ذخیره شود.
- زمان وقوع/دریافت UTC (مثلاً `observed_at`, `received_at`, `created_at`) و source/actor/correlation ID در رخداد حساس ثبت می‌شود.

## دامنه‌های موجودیت

| دامنه | موجودیت‌های مفهومی |
|---|---|
| Catalog | `Brand`, `Category`, `Product`, `ProductVariant`, `SpecificationDefinition`, `VariantSpecification`, `MediaAsset`, `PublishVersion` |
| Pricing | `PriceVersion`, `CostEntry`, `ExchangeRateSnapshot`, `DiscountRule` (در صورت تصمیم) |
| Supplier | `Supplier`, `SupplierOffer`, `SupplierQuote`, `SupplierInventorySnapshot`, `PurchaseOrder`, `PurchaseOrderLine`, `GoodsReceipt`, `GoodsReceiptLine` |
| Inventory | `InventoryLocation`, `InventoryBalance`, `InventoryMovement`, `StockReservation`, `StockReservationLine` |
| Customer & cart | `Customer`, `Address`, `Cart`, `CartLine`, `Consent/Preference` |
| Order | `SalesOrder`, `OrderLineSnapshot`, `OrderAddressSnapshot`, `OrderQuoteSnapshot`, `OrderEvent` |
| Payment | `PaymentAttempt`, `PaymentEvent`, `RefundRequest`, `RefundTransaction`, `SettlementRecord` |
| Fulfillment | `Shipment`, `CarrierEvent`, `ReturnRequest`, `WarrantyCase`, `Inspection/Disposition` |
| Cross-cutting | `ContentVersion`, `AuditEvent`, `OutboxEvent`, `IdempotencyRecord` |

این فهرست conceptual است؛ P1/حسابداری/حریم خصوصی می‌تواند دامنه را تغییر دهد. مدل tenant/multi-seller اضافه نمی‌شود مگر تصمیم صریح آینده.

## ERD و روابط

منبع renderable Mermaid در [ERD](diagrams/erd.md) است. روابط اصلی: یک family چند SKU دارد؛ supplier offer و snapshot به SKU/source متصل‌اند ولی موجودی فیزیکی نیستند؛ PO line با receipt پذیرفته‌شده به movement واقعی منتهی می‌شود؛ هر order چند line snapshot و payment/shipment/return مرتبط دارد؛ customer address زنده از `OrderAddressSnapshot` مستقل است.

## دانه‌بندی و قیود جدول‌های حساس

### SKU و مشخصات

- `ProductVariant`: `sku_id` داخلی، `product_id`, `merchant_sku` (منحصر‌به‌فرد در scope مصوب)، manufacturer part number با brand/source، config label، lifecycle state، `created_at`/`version`.
- `VariantSpecification`: `definition_id`, typed value, unit, source/provenance, verification status, valid/version context. فیلتر/مقایسه تنها فیلد تعریف‌شده و قابل اعتماد را مصرف می‌کند.
- تصاویر `MediaAsset` به SKU/variant و role اتصال دارند؛ mismatch/مجوز نامعلوم مانع انتشار است.

### تأمین و موجودی

- `SupplierInventorySnapshot` شامل supplier/offer/SKU، مقدار گزارش‌شده، status=`reported|verified|allocated|stale|unknown`, observed/received/valid-until، source reference و نسخه است. `verified` یا `allocated` موجودی فروشگاه نیست.
- `InventoryBalance` تفکیک location و bucket (`on_hand`, `reserved`, `quarantined`, `safety_stock`) را دارد؛ inbound در PO/GoodsReceipt مانده و قابل فروش نیست.
- `InventoryMovement` append-only با actor/reason/before-after/reference؛ اصلاح با movement جدید انجام می‌شود، نه حذف تاریخچه.

### قیمت، پول و snapshot سفارش

- `PriceVersion` شامل SKU, channel/market, exact integer amount + unit/currency, effective interval, source/actor/reason, version. فقط یک قیمت معتبر در scope/time طبق قید واحد باشد.
- `SalesOrder` علاوه بر state، مجموع‌ها و currency/unit دارد؛ `OrderLineSnapshot` نام/SKU/variant/specهای لازم، تعداد، unit price، discount/tax (فقط اگر مجاز و تعریف‌شده)، line total و نمایش/FX details زمان خرید را immutable نگه می‌دارد.
- `OrderQuoteSnapshot` hash/version و زمان بازاعتبارسنجی price/stock/shipping/policy را ثبت می‌کند. `OrderAddressSnapshot` کپی اطلاعات لازم مقصد است، نه FK به آدرسی که بعداً قابل ویرایش است.
- Payment amount/currency/provider reference برای تطبیق مستقل ذخیره می‌شود؛ raw card/CVV هرگز ذخیره نمی‌شود. وضعیت نامعلوم جداست.
- قانون حقوقی نگهداری، tax، فاکتور، آدرس، حذف و retention در D-17…D-20 باز است؛ snapshot مالی و درخواست حذف باید به مشاور ارجاع شود.

## تراکنش، uniqueness و retention

- مرز transaction برای reserve/order/price snapshot مشخص و کوتاه است؛ provider network call داخل DB transaction انجام نمی‌شود.
- قید یکتا برای external callback/reference و idempotency scope/key، foreign key برای روابط مالکانه و `CHECK` برای count/amount/status تا حد ممکن.
- تغییر schema با migration نسخه‌دار و rollout expand/contract؛ rollback برنامه‌ریزی‌شده و آزمون‌شده. هیچ اصلاح مستقیم prod DB به‌عنوان deployment پذیرفته نیست.
- soft-delete فقط برای داده‌ای که retention/history می‌طلبد؛ مگر policy تصویب‌شده، hard-delete مالی/audit ممنوع/نامعین است. Retention و legal hold هنوز بازند.
- indexها براساس query و EXPLAIN سنجیده شوند؛ index روی PII با ضرورت و محدودیت دسترسی.

## دادهٔ آزمایشی

هر seed آینده باید synthetic، واضحاً دارای namespace/label آزمایشی و قابل reset باشد. دادهٔ Mission 2 prototype از static file می‌آید و به DB منتقل نشده. این مأموریت هیچ schema, migration, seed یا CRUD نمی‌سازد.
