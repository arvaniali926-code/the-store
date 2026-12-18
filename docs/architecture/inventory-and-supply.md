# معنای موجودی، تأمین و دریافت

- **وضعیت:** مرز منبع تأییدشده در اسناد محصول و پیاده‌سازی محلی/آزمایشی Mission 5؛ سیاست فروش از تأمین‌کننده، TTL و safety stock همچنان تصمیم مالک‌اند.
- **نسخه / تاریخ:** 2.0 / 2026-12-18
- **اصل غیرقابل‌ابهام:** گزارش تأمین‌کننده (حتی بازبینی‌شده) هرگز موجودی فیزیکی فروشگاه نیست و با `on_hand` جمع نمی‌شود.
- **محدودیت:** در این Mission هیچ منبع تأمین واقعی، همگام‌سازی زمان‌بندی‌شده، PO، سفارش مشتری، پرداخت یا اعلان بیرونی پیاده نشده است.

## واژگان و bucketها

| واژه | تعریف فنی پیشنهادی | قابل فروش/گزارش به مشتری؟ |
|---|---|---|
| `on_hand` | کالای فیزیکی دریافت، شمارش و پذیرفته‌شده در مکان فروشگاه | تنها ورودی پایهٔ stock فروشگاه؛ هنوز reservation/quarantine/safety از آن کسر می‌شود |
| `reserved` | واحدی از on-hand که رزرو معتبر و منقضی‌نشده برای order دارد | به مشتری دیگری وعده داده نمی‌شود؛ سبد رزرو ایجاد نمی‌کند |
| `quarantined` | کالای فیزیکی قرنطینه/بازرسی/آسیب/مغایرت | فروش‌پذیر نیست تا disposition مجاز |
| `safety_stock` | حداقل ذخیرهٔ عملیاتی که از فروش‌پذیری کم می‌شود | سیاست/مقدار آن با مالک باز است |
| `inbound` | سفارش خرید/حمل درراه یا رسیدنشده | هرگز on-hand یا قابل رزرو نیست |
| `supplier_reported` | snapshot گزارش یک منبع، با SKU، زمان مشاهده/دریافت و expiry | گزارش منبع، نه موجودی تضمین‌شده |
| `supplier_verified` | تأیید منبع در زمان/کانال مشخص | هنوز دریافت فیزیکی فروشگاه نیست |
| `supplier_allocated` | تخصیص/رزرو از منبع تأمین‌کننده | هنوز دریافت و کنترل فروشگاه نیست |
| `stale / unknown` | TTL گذشته، منبع/زمان نامعلوم یا refresh ناموفق | به مشتری `نامعلوم/نیازمند استعلام`؛ هیچ تضمین یا checkout قطعی |

فرمول محلی Mission 5: `sellable = max(0, on_hand - reserved - quarantined - damaged - safety_stock)`. `on_hand` کل کالای فیزیکی پذیرفته‌شده است؛ `quarantined` و `damaged` زیرمجموعه‌های غیرقابل‌فروش آن‌اند و قید DB اجازه نمی‌دهد مجموع رزرو/قرنطینه/آسیب از on-hand بیشتر شود. همهٔ مقدارها عدد صحیح‌اند؛ هزینه‌ها در این محاسبه دخالت ندارند. ورودی snapshot تأمین‌کننده/inbound در فرمول وجود ندارد. مقدار پیش‌فرض safety stock صفر است اما این پیش‌فرض تصویب تجاری نیست؛ مالک باید مقدار عملیاتی را تعیین کند.

## جریان منبع تا انبار

این مسیر در M5 فقط تا حدی دستی است؛ PO، inbound، supplier connector و workflow receipt جزئی در این کد وجود ندارند.

1. `SupplierOffer` با یک `ProductVariant` دقیق نگاشت می‌شود؛ ابهام در انتخاب variant توسط فرم/مدیر حل می‌شود، نه با auto-match منبع زنده.
2. snapshot دستی در `SupplierStockSnapshot` فقط source، quantity اختیاری، `reportedAt` اختیاری، `receivedAt` خودکار و notes دارد؛ currency/price، raw supplier payload، TTL per SKU و reference خارجی در snapshot ذخیره نمی‌شوند.
3. snapshot جدید `UNVERIFIED` است؛ مدیر مجاز آن را جداگانه `VERIFIED` یا `REJECTED` می‌کند و reviewer/time/audit ثبت می‌شود. تخصیص supplier در این Mission نیست.
4. PO draft/approval/send/accept/ship و inbound مفهومی/آینده‌اند؛ در migration/API وجود ندارند. ثبت PO یا گزارش supplier، موجودی فیزیکی تولید نمی‌کند.
5. مدیر فقط پس از شمارش/پذیرش فیزیکی می‌تواند `RECEIPT` مستقل ثبت کند؛ partial-receipt workflow، serial/lot و تطبیق receipt با PO ساخته نشده است. damage/quarantine به bucket فیزیکی می‌رود.
6. هر `RECEIPT` یا تعدیل یک ledger movement با دلیل/مرجع می‌سازد؛ اصلاح با movement تازه است، نه overwrite history.
7. گزارش تازهٔ دستی هم ضمانت نیست. `reportedAt` اگر آینده باشد freshness `UNKNOWN` می‌شود؛ سنجش timeout/refresh واقعی وجود ندارد چون connector نیست.

## رزرو و race condition

سبد کاربر فقط قصد خرید است. رزرو customer/order در checkout **آینده** است: باید با `order_id`, SKU, quantity, actor/system, expiry/TTL, state/version اتمی و idempotent طراحی شود تا رقابت آخرین واحد فقط یک درخواست را بپذیرد. state پیشنهادی: `active → committed` پس از پرداخت verifyشده؛ یا `active → released/expired` در لغو/timeout/رد. policy مهلت و reconciliation برای payment نامعلوم نیازمند تصمیم مالی/مالک است. این‌ها هنوز در M5 پیاده نشده‌اند؛ شمارندهٔ `reserved` فعلی فقط حرکت دستی موجودی است.

[نمودار bucket و state](diagrams/inventory-states.md) فرایند مفهومی را نشان می‌دهد.

## نمایش در API/UI

الگوی آینده می‌تواند availability object غنی‌تری داشته باشد، اما contract M5 فقط status مشتری‌پسند است و `source`, `observedAt`, quantity یا `canProceed` supplier را عمومی نمی‌کند. واژگان طراحی [واژگان طراحی](../design/COMPONENT_SPECIFICATIONS.md) شامل «موجود در فروشگاه»، «گزارش تأمین‌کننده»، «تأییدشده نزد تأمین‌کننده»، «اختصاص‌یافته از تأمین‌کننده» و «داده کهنه/نامعلوم» هستند. Prototype از دادهٔ ساختگی استفاده می‌کند و دادهٔ عملیاتی نیست.

منبع stale/unknown یا قیمت تأییدنشده، CTA خرید قطعی را در طراحی آینده مسدود می‌کند یا به استعلام مصوب می‌برد؛ policy اینکه کالای supplier-sourced در چه شرایطی قابل سفارش است هنوز با D-04/D-05 باز است. در UI نباید supplier quantity با موجودی فیزیکی جمع یا یک badge عمومی «موجود» شود.

## آنچه در Mission 5 پیاده شده است (محلی)

- `SupplierCategory`, `Supplier`, `SupplierOffer`, `SupplierCostHistory` و `SupplierStockSnapshot` در migration `20261218133000_supplier_inventory` اضافه شده‌اند. Offer به `ProductVariant` دقیق وصل است؛ مبلغ خرید `DECIMAL(24,8)` و ارز سه‌حرفی جدا از `ProductVariant.priceRial` (قیمت فروش) ذخیره می‌شود. cost history فقط با افزودن نسخهٔ تازه تغییر می‌کند و prior/new amount، currency، source، actor، reason و time را دارد.
- `InventoryBalance` به‌ازای variant شامل on-hand، reserved، quarantined، damaged، safety stock و version است. `InventoryLedger` before/after هر bucket، actor، reason، reference و رویداد را نگه می‌دارد. `RECEIPT` برای رسید فیزیکی پذیرفته‌شده و `ADJUSTMENT` برای اصلاح شمارش مستند می‌توانند on-hand را تغییر دهند؛ هر دو باید دلیل/مرجع مدیر داشته باشند. ثبت snapshot هیچ balance/ledger نمی‌نویسد. هر mutation در transaction با `SERIALIZABLE`، قفل `FOR UPDATE` و اعتبارسنجی invariant انجام می‌شود؛ API فقط append می‌کند و migration، UPDATE/DELETE/TRUNCATE ledger را با trigger رد می‌کند.
- رزرو فقط یک شمارندهٔ عملیاتی داخلی با reference است، نه مدل سفارش/مشتری، idempotency رزرو یا checkout. `InventoryDiscrepancy` ثبت شمارش ناسازگار را از تعدیل فیزیکی جدا می‌کند؛ بستن مغایرت به‌تنهایی balance را تغییر نمی‌دهد.
- snapshot منبع، زمان گزارش/دریافت، وضعیت بررسی، زمان و شناسهٔ reviewer و یادداشت دارد. TTL سراسری ابتدا `null` است؛ در این حالت supplier data نامعلوم و برای تصمیم قطعی غیرقابل استفاده می‌ماند. `reportedAt` در صورت ثبت، مبنای age است؛ در نبودش زمان ثبت دستی (`receivedAt`) به‌کار می‌رود. زمان آینده، quantity خالی، منبع ردشده/تأییدنشده یا TTL تنظیم‌نشده «تازه و قابل‌فروش» محسوب نمی‌شود.
- API عمومی فقط وضعیت کلی `READY_TO_SHIP`, `ORDERABLE`, `OUT_OF_STOCK`, `STALE`, `UNKNOWN` را می‌دهد؛ هیچ نام تأمین‌کننده، قیمت خرید، مقدار منبع یا نام SKU تأمین‌کننده در آن نیست. `READY_TO_SHIP` فقط از sellable فیزیکی می‌آید. `ORDERABLE` تنها با TTL تنظیم‌شده، اجازهٔ سراسری فعال، opt-in پیشنهاد، تأمین‌کننده/پیشنهاد فعال و snapshot تازه/تأییدشده/مثبت ممکن است. `OUT_OF_STOCK` تنها وقتی همهٔ offerهای مجاز snapshot تازه/تأییدشدهٔ صفر دارند برمی‌گردد؛ نبود داده یعنی `UNKNOWN`، نه صفر.
- `InventoryPolicy.supplierStockOrderable` به‌طور پیش‌فرض خاموش است و `customerOrderable` هر offer هم false است. این دو کلید به‌تنهایی تصمیم مالک دربارهٔ روش فروش، وعدهٔ زمان تحویل یا workflow سفارش نیستند؛ تولید یا اعتماد به «قابل سفارش» بدون تصویب مالک مجاز نیست.
- آستانه‌های `LOW_SELLABLE_STOCK`, `STALE_SUPPLIER_SNAPSHOT`, `OPEN_DISCREPANCY`, `NO_ACTIVE_SUPPLIER` در آغاز غیرفعال‌اند؛ مدیر می‌تواند threshold را تنظیم کند. این‌ها فقط نمای هشدار مدیریتی‌اند؛ هیچ SMS، ایمیل، Telegram، webhook یا اعلان بیرونی ندارند.
- `SupplierSourceAdapter` صرفاً interface آینده است؛ هیچ implementation، credential، scheduler، polling یا فراخوانی شبکه ثبت نشده است. ثبت snapshot فعلی دستی و قابل بازبینی است.

TTL، safety stock، روش/نسبت انبار داخلی به فروش تأمین‌شونده، reserve expiry و مالک تصویب همچنان D-04…D-06/D-23 بازند. پیش‌فرض‌های fail-closed جایگزین تصمیم مالک نیستند.

## Failure و ممیزی

هیچ supplier endpoint، import، polling، queue یا retry worker وجود ندارد؛ timeout/outage source و duplicate import در M5 رخدادهای پیاده‌شده نیستند. کنترل‌های محلی فعلی:

- snapshot خالی/ردشده/کهنه/آینده یا TTL نامشخص → `UNKNOWN`/`STALE`, نه وعدهٔ supplier. هیچ refresh خودکار انجام نمی‌شود.
- invariant نامعتبر، رزرو over-sell یا خطای transaction → command رد/rollback؛ retry یا concurrency race واقعی PostgreSQL اثبات نشده است.
- discrepancy/تعدیل/آسیب → ثبت event/سابقهٔ جدا؛ بستن discrepancy به‌تنهایی balance را تغییر نمی‌دهد.
- `InventoryLedger` با trigger از UPDATE/DELETE/TRUNCATE عادی محافظت می‌شود؛ این tamper-proof در برابر مالک/DBA نیست. `AuditEvent` و supplier cost history در این تحویل فقط از مسیرهای append-only برنامه نوشته می‌شوند و trigger immutability مستقل ندارند. Logging مرکزی، alert delivery و PII retention نهایی وجود ندارد.

## موارد باز

منبع‌های مجاز و قراردادها، روش/نسبت انبار داخلی به فروش تأمین‌شونده، TTL هر supplier/SKU (فعلاً یک TTL سراسری اختیاری)، safety stock، reserve TTL، policy زمان payment unknown، شمارش چرخه‌ای، serial tracking و کنترل دو نفره (D-04…D-07, D-23) تصمیم مالک/عملیات‌اند. Mission 5 فقط ثبت/بازبینی دستی، ledger داخلی و سیاست fail-closed را فراهم کرده است؛ نه policy فروش، نه پذیرش ریسک، نه اتصال واقعی و نه سفارش/رزرو مشتری.
