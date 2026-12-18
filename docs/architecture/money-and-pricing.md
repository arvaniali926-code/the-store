# پول، واحدها و قیمت‌گذاری

- **وضعیت:** سیاست مالی/حسابداری همچنان پیشنهادی و نیازمند مالک/حسابدار است؛ M4 قیمت فروش Rial integer و M5 هزینهٔ خرید Decimal دقیق را در کد محلی پیاده کرده‌اند، اما order/FX/tax/ledger مالی وجود ندارد.
- **نسخه / تاریخ:** 2.0 / 2026-12-18
- **قید محصول:** binary floating point (`FLOAT/DOUBLE`) برای محاسبهٔ پول ممنوع؛ عدد، ارز و واحد باید صریح باشند.

## پیشنهاد نمایش و دفتر

پیشنهاد آغازین برای بازار ایران: ledger داخلی در **ریال صحیح (IRR، scale=0)** و قیمت مشتری در **تومان**. تبدیل، تابع/adapter نام‌دار و آزمون‌پذیر است: `1 تومان = 10 ریال`; `toman = rial / 10` و `rial = toman × 10`. تبدیل تومان به ریال دقیق است؛ تبدیل ریال به تومان تنها وقتی بدون باقیمانده باشد دقیق است. مبلغی که به تومان whole قابل نمایش نیست باید مطابق policy مصوب reject شود یا واحد/مقدار دقیق دیگری نشان دهد؛ rounding پنهان ممنوع. این پیشنهاد به معنی مصوبهٔ حسابداری/مالک نیست و D-08 باز است.

## مدل مبلغ پیشنهادی

مقدار مالی، عدد صحیح دقیق و همراه این context ذخیره شود:

- `amount_units`: مقدار صحیح signed 64-bit/`BIGINT`؛ مبلغ عملیاتی مجاز مثبت/صفر/منفی براساس domain و `CHECK` مشخص.
- `currency_code`: کد ISO 4217 برای ارز واقعی (برای دفتر پیشنهادی داخلی `IRR`).
- `unit_code`: واحد مقداری صریح؛ نمونهٔ داخلی `RIAL`; نمایش مشتری `TOMAN`؛ برای ارز خارجی currency-minor-unit و scale/version معتبر.
- `scale` و `currency_definition_version`: تنها اگر واحد به جزء کوچک‌تر تقسیم می‌شود، قرارداد آن را به‌صورت صریح و versioned نگه می‌دارد.
- `source`, `effective_at`, `recorded_at`, `rounding_policy_version` و `fx_snapshot_id` حسب مورد.

`amount_units` معنای «مقدار صحیح در unit_code» دارد؛ از نام مبهم `price` بدون ارز/واحد یا از binary float استفاده نشود. مبالغ خارجی در قرارداد داخلی با integer minor units همراه currency/scale، یا decimal دقیق ثابت با قاعدهٔ precision/rounding مصوب نگهداری شوند؛ تصمیم representation نهایی برای ارزهای تأمین‌کننده به D-07/D-08 وابسته است. نرخ FX فقط decimal دقیق (`NUMERIC`, decimal library) یا rational numerator/denominator است؛ float ممنوع. نرخ باید منبع، جهت، زمان مشاهده، اعتبار، کارمزد و نسخه داشته باشد.

### نمونهٔ قرارداد (ساختگی)

برای نمایش **۶۸٬۹۰۰٬۰۰۰ تومان نمونه**: `689000000` ریال در مدل داخلی؛ display amount `68900000` با واحد `TOMAN`. JSON contract می‌تواند integerها را به شکل رشتهٔ رقم ASCII بفرستد تا دقت clientهای JavaScript تضمین شود:

```json
{
  "amount": "689000000",
  "currency": "IRR",
  "unit": "RIAL",
  "scale": 0,
  "display": {"amount": "68900000", "unit": "TOMAN", "factor": {"numerator": 1, "denominator": 10}}
}
```

این نمونه قرارداد و مقدار ساختگی است، نه قیمت محصول. رشتهٔ API را UI با locale (`fa-IR`) format می‌کند؛ عدد فارسی/formatted string هرگز منبع محاسباتی نیست.

## قیمت، quote و snapshot

- `PriceVersion` immutable و versioned است: SKU، بازار/channel، amount/currency/unit، بازهٔ اعتبار، source/actor، reason و state انتشار.
- سبد ذخیره‌شده تضمین قیمت نیست. Quote checkout شامل نسخهٔ قیمت، تخفیف مصوب، هزینه‌های تعریف‌شده و زمان اعتبار می‌شود و قبل از order/payment مجدداً بررسی می‌گردد.
- اگر مبلغ/موجودی/هزینه تغییر کرد، مشتری باید مبلغ تازه را ببیند و به‌طور فعال تأیید کند؛ پرداخت با quote قدیمی ممنوع.
- هر `SalesOrder` و `OrderLineSnapshot` مقدار واحد، واحد پایه/نمایشی، نرخ FX/نسخه در صورت کاربرد، جمع سطر، تخفیف و اجزای جمع را snapshot می‌کند. ویرایش قیمت محصول آینده سفارش قبلی را تغییر نمی‌دهد.
- مالیات، تخفیف، هزینهٔ ارسال، fee، margin، بهای تمام‌شده و مقدار قابل استرداد فقط طبق تصمیم/قانون و provider قراردادشده اعمال می‌شوند؛ هیچ نرخ/معافیت/تعهدی در این مأموریت فرض نمی‌شود.

## قواعد محاسبه و آزمون

1. ابتدا unit/currency یکسان یا تبدیل مصوب؛ جمع‌زدن دو واحد/ارز متفاوت ممنوع.
2. ضرب `unit_amount × quantity` با کنترل overflow؛ مقدار/سقف باید توسط مالک/حسابدار مشخص شود.
3. FX با snapshot نرخ ثابت و جهت مشخص؛ تغییر نرخ امروز سفارش گذشته را بازنویسی نمی‌کند.
4. `rounding` تنها در محل صریح، با policy version، scale و آزمون boundary؛ تبدیل ریال/تومان برای ارقام قابل‌نمایش exact است.
5. قانون total = line totals − approved discounts + defined fees/tax به‌صورت invariant و با آزمون property/edge اجرا شود.
6. API، DB، log و گزارش‌ها amount + currency + unit را نگه‌دارند؛ log فرمت locale یا PII/secret ندارد.
7. callback/refund amount باید با order/payment snapshot برابر باشد و idempotency/unique reference داشته باشد.

## موارد باز/تأیید لازم

- **D-08:** واحد ledger نهایی، تعریف تومان/ریال و handling مبلغ غیرقابل تقسیم؛ مالک/حسابدار.
- **D-07/D-09:** منبع FX، cost allocation، margin، قیمت‌گذاری، تخفیف و اختلاف قیمت؛ مالی/مالک.
- **D-10/D-11:** currency/unit محدودیت درگاه و settlement/refund؛ provider/مالی.
- **D-17…D-20:** tax، فاکتور، لغو/refund، privacy/retention؛ مشاور واجد صلاحیت.

تا پیش از این پاسخ‌ها، این متن پیشنهاد مدل و policy است، نه مصوبه. کد محلی فقط مبلغ فروش کاتالوگ و history هزینهٔ تأمین‌کننده را exact نگه می‌دارد؛ quote/order/دفتر مالی/FX/مالیات/پرداخت پیاده نشده‌اند. جزئیات در [ثبت تصمیم‌ها](decision-register.md) و [ADR پول](adr/0004-exact-money-and-explicit-units.md) آمده است.
