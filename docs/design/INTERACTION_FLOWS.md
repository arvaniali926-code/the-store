# Interaction Flows — تعاملات و Prototype

- **وضعیت:** جریان‌های طراحی؛ prototype قابل اجرا در `docs/design/prototype/` فقط وضعیت محلی دارد.
- **نسخه / تاریخ:** 1.0 / 2026-12-18
- **اصل:** این سند Backend، اتصال پرداخت یا فرایند واقعی نمی‌سازد؛ جریان پرداخت فقط نقطه توقف/پیام نمایشی دارد.

## 1. پیدا کردن لپ‌تاپ از صفحه اصلی

1. **Home / initial:** کاربر search را focus می‌کند یا از دسته کاربردی استفاده می‌کند.
2. **Query / suggestions:** تایپ عبارت فارسی/لاتین؛ suggestion با arrow/Enter/Escape؛ خطا/عدم نتیجه متن راهنما.
3. **Results:** عنوان query، count، فیلتر، sort، card. Empty state پیشنهاد پاک‌کردن فیلتر/اصلاح عبارت، نه محصول ساختگی.
4. **PDP:** بازشدن مدل با قیمت، نوع موجودی و زمان داده کنار CTA؛ رفتن به anchor مشخصات.
5. **Back:** بازگشت به نتایج، query/filter/scroll حفظ شود.

**نقاط باز:** taxonomy، وزن فیلترها و جست‌وجوی فارسی مطابق D-21/D-26. اطلاعات product/status در Prototype آزمایشی است.

## 2. استفاده از فیلترها

1. روی «فیلترها»/sidebar کلیک یا keyboard.
2. انتخاب قیمت (تومان)، برند و specs؛ count به‌روزرسانی؛ selected chip با remove مستقل.
3. موبایل: sheet modal با focus trap؛ در prototype انتخاب‌ها بلافاصله count/نتیجه نمونه را محاسبه می‌کنند و «نمایش N مدل» sheet را می‌بندد. backdrop/Escape می‌بندند و focus به trigger برمی‌گردد؛ «پاک‌کردن همه» انتخاب‌ها را reset می‌کند.
4. نسخه واقعی می‌تواند draft/apply را پس از تست latency/کاربر انتخاب کند؛ prototype URL را تغییر نمی‌دهد و state فقط در حافظه است.
5. اگر نتیجه صفر شد، علت + clear one/all و back.

**حرکت:** filter فوری فقط اگر latency و حفظ focus مناسب؛ filterهای گران به CTA اعمال. هیچ فیلتر به‌طور پنهان refresh صفحه/selection را حذف نمی‌کند.

## 3. مشاهده و بررسی محصول

1. card → PDP؛ card نام دقیق/حداکثر 3 spec/قیمت+واحد/status کوتاه می‌دهد.
2. PDP: گالری، تصویر alt، title/model، نوع و منبع موجودی با زمان update، warranty، price و variant؛ سپس CTA.
3. وضعیت‌ها جدا و غیرقابل‌جمع‌اند: موجودی فیزیکی فروشگاه؛ گزارش اولیه تأمین‌کننده؛ تأیید منبع نزد تأمین‌کننده (نه موجودی فروشگاه)؛ تخصیص تأمین‌کننده (هنوز دریافت‌نشده)؛ گزارش stale/موجودی نامعلوم (استعلام تازه لازم).
4. Tab/anchor به مشخصات، درگاه‌ها، FAQ و مشابه‌ها؛ value unknown مشخص.
5. stock/price revalidation: با تغییر داده، alert داخل price area و تأیید تازه؛ stale/unknown یا price unverified خرید قطعی را block می‌کند.
6. Prototype این پنج وضعیت را با data منبع/زمان ساختگی نشان می‌دهد؛ فقط وضعیت نمونه «موجود در فروشگاه» CTA افزودن به سبد محلی می‌گیرد. هیچ CTA سفارش/پرداخت واقعی نیست.
7. gallery zoom/drawer در دسکتاپ؛ prototype تصویرسازی را با پیام توضیحی نشان می‌دهد، نه zoom یا عکس SKU واقعی.

## 4. مقایسه دو یا چند لپ‌تاپ

1. «مقایسه» در card; انتخاب از دو یا چند SKU؛ compare tray sticky ظاهر می‌شود.
2. tray نام و تعداد دارد؛ remove/clear; آستانه تعداد و max selection بعد از design test تعیین شود.
3. compare page: اختلاف/ویژگی grouped, units, unknown; price/warranty/status کنار title.
4. remove/replace → row/card update؛ navigation PDP/cart.
5. Mobile: selector/card compare; scroll cue؛ compare table swipe تنها روش نیست.

**Accessibility:** `aria-pressed`, keyboard toggle, unique product accessible name, state announcement. Compare P1 است، اما prototype برای مسیر مورد درخواست نمونه‌سازی می‌کند.

## 5. افزودن به علاقه‌مندی

1. کاربر favorite را از card/PDP انتخاب می‌کند.
2. icon تغییر shape/label به `حذف از علاقه‌مندی‌ها`; toast کوتاه/اعلان nonintrusive.
3. صفحه wishlist item/status جاری و CTA add cart را نشان می‌دهد.
4. مهمان: در prototype حافظه موقت session؛ محصول نهایی بین local/account merge بر اساس D-14/F-SEL-03 تصمیم می‌گیرد.
5. Error sync/unauthorized، item را بی‌صدا پاک نمی‌کند؛ remove قابل undo یا confirm مناسب.

## 6. افزودن به سبد

1. card یا PDP CTA؛ قبل از add حالت اولیه بررسی می‌شود.
2. prototype: افزودن فقط برای نمونه‌ای با status موجودی فروشگاه؛ header count و پیام محلی دیده می‌شود و کاربر با control سبد به cart می‌رود. supplier/stale/unknown افزودن را block می‌کند.
3. طرح production: button busy/disable double click؛ mini-cart/drawer با SKU، مقدار، قیمت، status و دو اقدام ادامه خرید/مشاهده سبد؛ قیمت/stock قابل refresh است.
4. quantity/remove در cart؛ سبد به معنی reserve نیست.
5. data stale/unavailable: inline message، CTA غیرفعال یا استعلام، سبد قبلی حفظ می‌شود.

## 7. ثبت سفارش — نمونه UI بدون پرداخت

1. Cart → بازاعتبارسنجی price/stock (نمونه prototype محلی فقط state mock).
2. Checkout step 1: ورود یا مهمان طبق مالک؛ prototype از fake customer/no backend استفاده می‌کند.
3. انتخاب/add آدرس، validate, snapshot.
4. روش ارسال و هزینه/time از گزینه‌های **نمونه**؛ هر منبع واقعی باید در آینده انتخاب شود.
5. خلاصه کالا، تخفیف در صورت فعال، هزینه، جمع و واحد تومان؛ پذیرش شرایط.
6. «ادامه به پرداخت نمایشی» در prototype نتیجه نمایشی نشان می‌دهد که پرداخت انجام نشده و درگاه متصل نیست. دکمه هرگز browser redirect یا API واقعی انجام نمی‌دهد.
7. order state فقط local demo label؛ هیچ سفارش واقعی/شناسه حقیقی ساخته نمی‌شود.

**خطاها:** price change → نشان اختلاف و confirm؛ stock stale → stop/استعلام؛ address invalid → field error; error payment → no false success.

## 8. ورود و پیگیری سفارش

1. حساب → ورود نمایشی; در prototype ورود backend نیست و تنها نما/نمونه اطلاعاتی نشان می‌دهد.
2. داشبورد mock order با badge «آزمایشی»؛ open details.
3. timeline مرحله‌های نمونه با timestamp illustrative؛ tracking link disabled/none چون carrier واقعی نیست.
4. customer account route فقط UI spec؛ phone/address/customer data واقعی جمع یا ارسال نمی‌شود.
5. status unavailable: نمایش آخرین زمان mock یا «رهگیری آزمایشی»؛ action تماس فقط placeholder.

## 9. تعامل پنل مدیریت نمونه

- نمای dashboard نمونه برای ارزیابی visual language؛ هیچ ویرایش واقعی، تأیید پرداخت، تغییر stock یا نقش اجرا نمی‌شود.
- stock buckets در طراحی آتی باید on-hand/reserved/quarantine/supplier-reported جدا باشند؛ با action حساس، confirm preview و audit summary.
- mobile admin ابتدا صف/مشاهده، سپس عملیات محدود و confirm; عملیات bulk/مالی به دسکتاپ.

## 10. رفتار حالت‌ها و جزئیات تعامل

- **Hover:** enhancement فقط pointer؛ keyboard focus معادل دارد.
- **Click/submit:** busy state؛ جلوگیری از double-submit؛ بعد از async focus/announcement درست.
- **Dialog:** initial focus، Escape (به‌جز عملیات commit بحرانی که متن توضیح می‌دهد)، focus trap/restore. در prototype منوی موبایل و sheet فیلتر modal هستند؛ Escape/backdrop و focus return پیاده شده است.
- **Toast:** نتیجه کوتاه؛ خطای پرداخت/stock نیازمند inline persistent state.
- **Search/filters:** `Back` مرورگر در محصول واقعی state را حفظ کند؛ prototype query/filter را در حافظه نگه می‌دارد، chipها حذف‌پذیر و empty واضح‌اند.
- **Status:** متن+آیکون/شکل، نه فقط رنگ؛ source/time، جدا بودن on-hand/report/verified/allocated، stale/unknown و عدم امکان خرید قطعی هنگام عدم اطمینان.
- **Prototype filters:** روی موبایل live-preview و دکمه «نمایش N مدل» برای بستن sheet دارد؛ این نمونه مالکانه‌کردن الگوی draft/apply نهایی نیست.
- **Motion:** 120–240ms؛ reduced-motion honoring.

## 11. وضعیت Prototype

Prototype کارکردی باید این هشت مسیر را در یک فایل استاتیک/محلی بازسازی کند: search/filter، PDP، compare، favorites، cart، checkout mock، account/tracking. تمام data fake و در UI برچسب‌خورده؛ تمام state در حافظه مرورگر و بدون network call. Edge caseهایی که backend واقعی می‌خواهند صرفاً با message mock نمایش داده می‌شوند.