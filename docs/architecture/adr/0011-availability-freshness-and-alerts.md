# ADR-0011: availability عمومی fail-closed و هشدار مدیریتی محلی

- **Status:** Proposed؛ الگوریتم و پنل محلی Mission 5 پیاده شده‌اند؛ TTL، فروش از منبع و اعلان تجاری تصمیم مالک نیستند.
- **تاریخ:** 2026-12-18
- **مرتبط:** [موجودی و تأمین](../inventory-and-supply.md)، [قرارداد API](../api-contracts.md)، [ADR-0005](0005-inventory-source-separation.md)، D-04…D-06/D-23.

## زمینه

مقدار تأمین‌کننده یک snapshot زمان‌مند است، نه وعده. زمان دریافت تازه می‌تواند یک گزارش تاریخی را پنهان کند. کاتالوگ عمومی نباید هزینه، نام منبع یا مقدار خصوصی را افشا کند و دادهٔ کهنه/نامعلوم را موجودی قطعی بنامد.

## تصمیم پیشنهادی و پیاده‌شده

- freshness در `apps/api/src/inventory/availability.ts` یکجا محاسبه و unit-tested می‌شود. `reportedAt` اگر موجود باشد مبناست؛ در ورود دستی بدون آن، `receivedAt` مبنای زمان ثبت است. زمان آینده/quantity نامعلوم/بدون TTL/تأییدنشده/ردشده قابل اتکا نیست.
- TTL سراسری ابتدا null/unconfigured است. فعال‌کردن سفارش از supplier نیز به‌طور پیش‌فرض false است؛ `customerOrderable` هر offer هم false است.
- `READY_TO_SHIP` فقط از sellable physical balance می‌آید. `ORDERABLE` تنها با policy سراسری فعال + offer/supplier فعال + opt-in صریح offer + snapshot تازه و تأییدشده با quantity مثبت ممکن است. `OUT_OF_STOCK` نیز فقط از تمام offerهای صریحاً orderable با snapshot تازه/تأییدشدهٔ صفر نتیجه می‌شود. سایر حالات fail-closed به `STALE` یا `UNKNOWN` می‌روند.
- پاسخ عمومی محصول/variant فقط state کلی را می‌دهد؛ supplier name، cost، quantity، source یا supplier SKU را نشان نمی‌دهد. API عمومی برای ساخت سفارش/پرداخت endpoint ندارد.
- قواعد `LOW_SELLABLE_STOCK`, `STALE_SUPPLIER_SNAPSHOT`, `OPEN_DISCREPANCY`, `NO_ACTIVE_SUPPLIER` آستانهٔ مدیر دارند و خاموش آغاز می‌شوند. خروجی فقط admin alert view است؛ هیچ SMS/email/Telegram/webhook/outbound notification ارسال نمی‌شود.
- `SupplierSourceAdapter` صرفاً interface آینده است؛ هیچ network client/credential/sync job/adapter concrete یا import خارجی وجود ندارد.

## گزینه‌های بررسی‌شده

- TTL یا supplier-orderable مثبتِ hard-coded: رد؛ تصمیم فروش/عملیات مالک است.
- استفاده از آخرین مقدار با وجود stale/unknown: رد؛ ادعای availability نادرست.
- provider alerting در این Mission: رد؛ هزینه/قانون/رضایت/کانال تأیید نشده.

## پیامد و موارد باز

Public availability متکی به رکوردهای ثبت‌شده است؛ هر دادهٔ دستی هنوز ادعای stock واقعی نیست. بدون physical sellable balance یا snapshot تازه/تأییدشدهٔ offer صریحاً مجاز، پاسخ قطعی ORDERABLE/OUT_OF_STOCK تولید نمی‌شود و نبود هر دو منبع UNKNOWN است. تا زمان تصمیم مالک هیچ supplier sale workflow یا سفارش مشتری ایجاد نمی‌شود. TTL per supplier/SKU، تفسیر verification، حد safety-stock، سیاست سفارش/تأمین، triggerهای alert، severity، recipient، retention و کانال notification بازند. آستانهٔ محلی نیز اعلان بیرونی یا SLA نیست.

## آزمون و شواهد

تست‌ها physical-vs-supplier separation، reportedAt stale حتی با receivedAt تازه، unverified/unknown, no-TTL، gateهای orderable، صفر تأییدشده و خلاصهٔ چند variant را پوشش می‌دهند. تست DB واقعی و مرور مالک روی سیاست انجام نشده است.
