# بین‌المللی‌سازی و locale

- **وضعیت:** قواعد پایهٔ بازار ایران از اسناد محصول تأییدشده؛ مدل rollout چندبازاره و قواعد مالی/حقوقی باز است.
- **نسخه / تاریخ:** 1.0 / 2026-12-18
- **تفکیک الزامی:** `locale`, `market`, `currency`, `display_unit`, `timezone`, `shipping_zone` و `payment_method` یک مفهوم نیستند.

## بازار آغازین و UI

- نیازمندی قطعی: ایران، فارسی، RTL و نمایش مشتری به تومان؛ prototype در `docs/design/prototype/` دارای `lang="fa"`, `dir="rtl"` و دادهٔ ساختگی است.
- طراحی واقعی باید از [Design System](../design/DESIGN_SYSTEM.md), [تایپوگرافی](../design/TYPOGRAPHY.md), [دسترس‌پذیری](../design/ACCESSIBILITY.md), [Responsive Design](../design/RESPONSIVE_DESIGN.md) و واژگان وضعیت [components](../design/COMPONENT_SPECIFICATIONS.md) پیروی کند؛ این مستندات مصوبهٔ برند/فونت/مجوز نیستند.
- Root document locale/direction را مشخص کند؛ نواحی شناسه/URL/model/Part Number/serial/ref که LTR هستند با bidi isolation (`<bdi>` یا معادل) render شوند. «RTL» یعنی ترتیب layout/تعامل معنادار، نه mirror کور icon یا رشتهٔ لاتین.
- Persian/Arabic glyph normalization فقط برای جست‌وجوی مقایسه‌ای/فیلتر ورودی و در سطح index/query انجام شود؛ مقدار اصلی مدل/Part Number/case/punctuation به شکل مخرب عوض نشود. نیم‌فاصله و حروف ی/ک، ارقام و diacritics policy دارند و باید با corpus واقعی/تست مالکانه انتخاب شوند.

## قالب‌بندی دقیق

- مقدار عددی و تاریخ در domain، locale-formatted string نباشد؛ عدد و value/unit canonical ذخیره شود. در UI `Intl.NumberFormat` یا formatter تست‌شده با `fa-IR`, `maximumFractionDigits`/currency/display policy استفاده شود.
- قیمت کنار تومان واضح، nonbreaking در صورت نیاز؛ amount/currency/unit از API می‌آید و UI rounding پنهان نمی‌کند.
- ارقام فارسی/لاتین policy یکنواخت دارد: نمایشی متناسب با مخاطب، اما شناسهٔ فنی، order/reference، SKU و ورودی provider canonical حفظ می‌شوند. آزمون screen reader برای مبلغ/واحد لازم است.
- unitهای سخت‌افزاری استاندارد (GiB/GB، inch، kg، Wh و غیره) به field/unit definition وصل باشند؛ label ترجمه می‌شود، value مقدار دقیق منبع را نگه می‌دارد.
- timestamp در ذخیره UTC؛ تبدیل timezone و تقویم نمایشی مستقل. timezone بازار/کسب‌وکار و تقویم شمسی در رسید/گزارش هنوز تصمیم مالک/مالی است.

## محتوای ترجمه‌پذیر

- `Product`, `Variant`, `SpecificationDefinition`, `ContentPage`, `PolicyVersion` هویت ساختاری مستقل از translation دارند؛ ترجمه با `locale`, `source`, `version`, `review_state` و fallback صریح.
- دادهٔ فنی و catalog identity از label/text ترجمه‌شده جداست؛ نبود ترجمه «ترجمه نشده» است، نه تخمین خودکار.
- URL slug/canonical/SEO و localized navigation بر اساس locale config؛ title/structured data فقط از دادهٔ منتشر/معتبر.
- Product spec names, status vocabulary, warranties/policies require editorial review; AI auto-translation/AI content در P0 فرض نمی‌شود.

## جداسازی بازار و پول

یک `market` config آینده می‌تواند localeهای فعال، default timezone، currency/unit policy، address validation, shipping zones, legal/content set, supported payment methods و tax profile را جدا نگه دارد. از فیلد مبهم country برای تمام این قواعد، یا hard-code کردن تومان/ایران در domain/route، پرهیز شود. اما ایجاد multi-tenant/marketplace یا فروش در بازار دوم در Mission 3 مجاز/تصویب نشده است.

ریال/تومان یک تصمیم دامین مالی است، نه فقط i18n؛ جزئیات [پول و قیمت](money-and-pricing.md) و D-08. قیمت ارز خارجی/FX برای supplier snapshot از locale formatting جداست.

## آزمون‌ها و موارد باز

Cross-locale tests برای RTL/long Persian، mixed bidi، sorting/filter/search Persian-Arabic variants، model Latin, digit policy, keyboard, screen reader, currency conversion, date/time/timezone, overflow text و SEO canonical لازم است. نیاز زبان دوم/بازار دیگر D-28؛ فونت مجوز/میزبانی D-03 design; تقویم/تایم‌زون، fallback translation، tax/payment locale و زبان content هنوز open. هیچ ترجمهٔ واقعی، بازار جدید یا هویت/فونت نهایی در این مأموریت اضافه نشده.
