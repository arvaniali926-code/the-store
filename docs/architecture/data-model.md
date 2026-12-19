# مدل دادهٔ مفهومی و قواعد ذخیره‌سازی

- **وضعیت:** schema و migrationهای catalog، supplier/inventory، customer/order و Mission 8 commerce foundations در repository هستند. تمام داده‌ها محلی/آزمایشی‌اند؛ هیچ اتصال پرداخت یا حمل واقعی وجود ندارد.
- **نسخه / تاریخ:** 2.0 / 2026-12-18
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
| Supplier | پیاده‌شده: `SupplierCategory`, `Supplier`, `SupplierOffer`, `SupplierCostHistory`, `SupplierStockSnapshot`; آینده/مفهومی: `PurchaseOrder`, `PurchaseOrderLine`, `GoodsReceipt`, `GoodsReceiptLine` |
| Inventory | پیاده‌شده: `InventoryPolicy`, `InventoryBalance`, `InventoryLedger`, `InventoryDiscrepancy`, `InventoryAlertRule`; آینده/مفهومی: `InventoryLocation`, order-linked `StockReservation`, `StockReservationLine` |
| Customer & cart | `Customer`, `Address`, `Cart`, `CartLine`, `Consent/Preference` |
| Order | `SalesOrder`, `OrderLineSnapshot`, `OrderAddressSnapshot`, `OrderQuoteSnapshot`, `OrderEvent` |
| Payment | Implemented locally: `Payment`, `PaymentEvent`; refund amount/status remains simulator-only. Settlement, real gateway references and bank records are out of scope. |
| Fulfillment & after-sales | Implemented locally: `ShippingMethod`, multi-package `Shipment`, `ShipmentEvent`, `AfterSalesCase`, `AfterSalesActivity`; carrier operation, inspection/RMA and warranty policy remain open. |
| Cross-cutting | `ContentVersion`, `AuditEvent`, `OutboxEvent`, `IdempotencyRecord` |

این فهرست conceptual است؛ P1/حسابداری/حریم خصوصی می‌تواند دامنه را تغییر دهد. مدل tenant/multi-seller اضافه نمی‌شود مگر تصمیم صریح آینده.

## ERD و روابط

منبع renderable Mermaid در [ERD](diagrams/erd.md) است. روابط اصلیِ پیاده‌شده: یک family چند SKU دارد؛ supplier offer و snapshot به variant/source متصل‌اند ولی موجودی فیزیکی نیستند؛ رسید فیزیکی پذیرفته‌شده و تعدیل شمارش مستند هرکدام با command جدا `InventoryLedger` می‌سازند؛ supplier snapshot هیچ‌کدام نیست. روابط سفارش/پرداخت/مشتری/بسته و after-sales مطابق schema محلی Mission 7/8 پیاده شده‌اند؛ provider، settlement، transport API و commercial returns هنوز خارج از دامنه‌اند.

## پیاده‌سازی Mission 8: تجارت محلی پرداخت/ارسال/خدمات

مدل‌ها و قیود واقعی Mission 8 در [مستند مستقل پرداخت و ارسال](payments-shipping-after-sales.md) هستند: `Payment/PaymentEvent`, `ShippingMethod/Shipment/ShipmentEvent`, `AfterSalesCase/AfterSalesActivity`. amountها integer `BIGINT` هستند؛ unique idempotency keys، checkهای مبلغ/بازپرداخت، foreign keys و history events دارند. `CONFIRMED` وضعیت تازه سفارش بعد از simulator-success transaction است؛ این هیچ وجهی را دریافت نمی‌کند. Fee ارسال به‌عنوان snapshot ذخیره می‌شود اما در total سفارش لحاظ نشده. برای دیدن وضعیت/تصمیم‌های تجاری باز، [OPEN_DECISIONS](../product/OPEN_DECISIONS.md) را ببینید.

## پیاده‌سازی Mission 5: جدول‌ها و قیود

- `SupplierCategory` کلید توسعه‌پذیر دارد؛ `Supplier` وضعیت `ACTIVE/INACTIVE/ARCHIVED` و فیلدهای تماس/تجاری خصوصی دارد. آرشیو نرم است.
- `SupplierOffer` به یک `Supplier` و یک `ProductVariant` دقیق وصل می‌شود و برای هر زوج یکتا است. `purchaseAmount DECIMAL(24,8)` و `purchaseCurrencyCode` از `ProductVariant.priceRial BIGINT` (قیمت فروش) جدا هستند. هیچ هزینه یا تماس تأمین‌کننده در API عمومی وجود ندارد.
- `SupplierCostHistory` قبل/بعد، ارز قبل/بعد، source، actor، reason و زمان را به‌صورت نسخهٔ افزودنی نگه می‌دارد. API تغییر/حذف نسخهٔ قبلی ندارد؛ هزینه فقط به رشتهٔ ده‌دهی دقیق وارد و از DB به رشته serialize می‌شود، نه `Float/Double`.
- `SupplierStockSnapshot` به `SupplierOffer` متصل است، تعداد می‌تواند `null`/unknown باشد و source/report time/received time/status/reviewer/time/note دارد. snapshotها از balance جدا و تنها API مدیریتی دارند.
- `InventoryBalance` یک row به‌ازای variant و شمارنده‌های عدد صحیح `onHand`, `reserved`, `quarantined`, `damaged`, `safetyStock`, `version` دارد. قید DB نامنفی‌بودن و زیرمجموعه‌بودن رزرو/قرنطینه/آسیب از on-hand را enforce می‌کند.
- `InventoryLedger` پیش/پس هر bucket، event type، reason، reference، actor و زمان را نگه می‌دارد. command در transaction `SERIALIZABLE` با `SELECT … FOR UPDATE` و invariantهای برنامه انجام می‌شود؛ trigger migration، `UPDATE`/`DELETE`/`TRUNCATE` عادی را رد می‌کند و FKهای actor/offer از حذف مرجع جلوگیری می‌کنند. این کنترل در برابر مالک/DBA دارای اختیار DDL، خاموش‌کردن trigger یا دورزدن کنترل‌های پایگاه‌داده مرز امنیتی نیست.
- `InventoryDiscrepancy` مورد انتظار/مشاهده‌شده و state بازبینی/حل را مستقل نگه می‌دارد؛ update status به balance دست نمی‌زند و Audit تاریخچهٔ تغییر را ثبت می‌کند.
- `InventoryPolicy` singleton تنظیمات freshness/orderability دارد؛ پیش‌فرض TTL برابر `null` و `supplierStockOrderable=false` است. `InventoryAlertRule` تنظیمات محلی و پیش‌فرض غیرفعال دارد. هیچ outbox یا provider notification ساخته نشده.

## دانه‌بندی و قیود جدول‌های حساس

### SKU و مشخصات

- `ProductVariant`: `sku_id` داخلی، `product_id`, `merchant_sku` (منحصر‌به‌فرد در scope مصوب)، manufacturer part number با brand/source، config label، lifecycle state، `created_at`/`version`.
- `VariantSpecification`: `definition_id`, typed value, unit, source/provenance, verification status, valid/version context. فیلتر/مقایسه تنها فیلد تعریف‌شده و قابل اعتماد را مصرف می‌کند.
- تصاویر `MediaAsset` به SKU/variant و role اتصال دارند؛ mismatch/مجوز نامعلوم مانع انتشار است.

### تأمین و موجودی

- جدول واقعی `SupplierStockSnapshot` دارای وضعیت verification (`UNVERIFIED/VERIFIED/REJECTED`) و زمان/بازبین است؛ تازگی از `reportedAt` و در نبود آن از `receivedAt` در helper واحد سنجیده می‌شود. TTL سراسری در ابتدا unset است، پس هیچ snapshot از آن مسیر definite availability نمی‌سازد.
- `InventoryBalance` شمارندهٔ فیزیکی و چهار کسر عملیاتی (رزرو/قرنطینه/آسیب/حد احتیاطی) دارد؛ inbound/PO/GoodsReceipt در این Mission مدل نشده.
- `InventoryLedger` قبل/بعد را برای on-hand/reserved/quarantined/damaged/safetyStock نگه می‌دارد. اصلاح با رویداد جدید و reference انجام می‌شود؛ API هیچ update/delete ledger ندارد.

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

دادهٔ seed کاتالوگ همچنان synthetic و در محیط توسعه است؛ برای supplier، cost، snapshot، balance، ledger یا discrepancy هیچ seedای وجود ندارد. دادهٔ مدیریتی را فقط پس از ورود مدیر می‌توان دستی ساخت و خود آن به‌خودی‌خود واقعی/معتبر تلقی نمی‌شود. هر fixture آینده باید synthetic، واضحاً نام‌گذاری‌شده و قابل reset باشد. Migration Mission 5 روی PGlite محلی آزموده می‌شود؛ سازگاری PostgreSQL واقعی در این محیط هنوز تأیید نشده است.
