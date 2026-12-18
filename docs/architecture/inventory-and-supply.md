# معنای موجودی، تأمین و دریافت

- **وضعیت:** مدل رفتاری پیشنهادی بر پایهٔ الزام محصول؛ policyهای فروش/تأمین نیازمند مالک‌اند.
- **نسخه / تاریخ:** 1.0 / 2026-12-18
- **اصل غیرقابل‌ابهام:** supplier-reported، supplier-verified و supplier-allocated هیچ‌گاه با on-hand فروشگاه یکی یا جمع نمی‌شوند.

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

فرمول مرجع پیشنهادی برای فروش‌پذیری فروشگاه: `available_to_sell = max(0, on_hand - reserved - quarantined - safety_stock)`. قید DB/transaction از منفی‌شدن balance جلوگیری می‌کند. مقدار supplier/inbound در این فرمول وجود ندارد. policy رزرو و safety stock پیش از پیاده‌سازی با D-04…D-06 تصمیم‌گیری شود.

## جریان منبع تا انبار

1. supplier/offer به SKU داخلی map می‌شود؛ تطبیق مبهم/ناقص fail-closed است.
2. گزارش منبع به `SupplierInventorySnapshot` با source, observed time, received time, TTL, currency/price (اگر گزارش شده) و raw reference کمینه ثبت می‌شود.
3. تأیید یا تخصیص فقط با actor/مدرک/زمان/اعتبار جدید رخداد جداست؛ سابقهٔ گزارش حذف نمی‌شود.
4. PO draft/approval/send/accept/ship به‌عنوان stateهای procurement می‌ماند. ارسال PO یا کالا درراه، موجودی فیزیکی تولید نمی‌کند.
5. Goods receipt جزئی با شمارش SKU/تعداد/بسته/serial در صورت policy؛ مغایرت/آسیب به quarantine می‌رود.
6. فقط مقدار پذیرفته‌شده پس از receive/check یک inventory movement مثبت می‌سازد. اصلاح بعدی با movement منفی/مثبت و دلیل، نه update بی‌ردپا.
7. گزارش stale/قطع اتصال به unknown می‌رود؛ آخرین timestamp ممکن است برای توضیح نمایش داده شود اما مقدارش قابل فروش فرض نمی‌شود.

## رزرو و race condition

سبد کاربر فقط قصد خرید است. رزرو آینده در checkout با `order_id`, SKU, quantity, actor/system, expiry/TTL, state/version می‌آید. reserve باید در DB اتمی باشد (row lock/conditional update/optimistic version و قید کمکی) تا دو درخواست برای آخرین واحد فقط یکی را بگیرد. state پیشنهادی: `active → committed` پس از پرداختِ verifyشده؛ یا `active → released/expired` در لغو/timeout/رد. انتقال‌ها idempotent و audit‌شده‌اند. اگر payment نامعلوم است رزرو را بی‌قاعده آزاد/تأیید نکن؛ policy مهلت و reconciliation به تصمیم مالی/مالک نیاز دارد.

[نمودار bucket و state](diagrams/inventory-states.md) فرایند مفهومی را نشان می‌دهد.

## نمایش در API/UI

در API یک availability object باید `kind`, `source`, `observedAt`, `freshUntil`/`ageStatus`, `quantity` (فقط مجاز)، و `canProceed`/reason واضح داشته باشد. واژه‌ها با [واژگان طراحی](../design/COMPONENT_SPECIFICATIONS.md) همسو هستند: «موجود در فروشگاه»، «گزارش تأمین‌کننده»، «تأییدشده نزد تأمین‌کننده»، «اختصاص‌یافته از تأمین‌کننده»، «داده کهنه/موجودی نامعلوم». زمان/منبع ساختگی prototype دادهٔ عملیاتی نیست.

منبع stale/unknown یا قیمت تأییدنشده، CTA خرید قطعی را در طراحی آینده مسدود می‌کند یا به استعلام مصوب می‌برد؛ policy اینکه کالای supplier-sourced در چه شرایطی قابل سفارش است هنوز با D-04/D-05 باز است. در UI نباید supplier quantity با موجودی فیزیکی جمع یا یک badge عمومی «موجود» شود.

## Failure و ممیزی

- تأمین‌کننده timeout/خطای API → `unknown`, alert/queue بازبینی و fallback دستی ثبت‌شده؛ retry محدود/idempotent.
- import مبهم یا duplicated → قرنطینهٔ داده، نه overwrite خودکار.
- race یا تعداد منفی → rollback و response conflict قابل‌فهم.
- دریافت جزئی/مغایرت/آسیب → movement/receiptهای مستقل؛ بدون silently close PO.
- audit شامل actor/service, زمان UTC, source, علت, reference, before/after؛ log عادی PII/secret ندارد.

## موارد باز

منبع‌های مجاز و قراردادها، روش/نسبت انبار داخلی به فروش تأمین‌شونده، TTL هر supplier/SKU، safety stock، reserve TTL، policy زمان payment unknown، شمارش چرخه‌ای، serial tracking و کنترل دو نفره (D-04…D-07, D-23) تصمیم مالک/عملیات‌اند. این سند policy فروش یا تأیید ریسک نمی‌سازد و هیچ اتصال یا stock workflow را پیاده نمی‌کند.
