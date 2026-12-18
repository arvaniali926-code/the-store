# Design System — سیستم طراحی فروشگاه

- **وضعیت:** نسخه پیشنهادی 1.0؛ برند/فونت/تم نهایی نیازمند تأیید مالک
- **مبنای طراحی:** فروشگاه تک‌مالک لپ‌تاپ نو؛ فارسی و RTL؛ قیمت UI به تومان؛ P0/P1 از `docs/product/FEATURE_CATALOG.md`
- **پروتوتایپ:** `docs/design/prototype/index.html` — داده و تعاملات نمونه، بدون backend یا پرداخت

## 1. اصول

1. یک حقیقت محصولی در هرجا: نام/variant/قیمت/تأمین در card، PDP، compare و cart سازگار باشند.
2. پیش‌فرض‌های بصری برای خوانایی و تصمیم؛ نه تزئین.
3. RTL واقعی، اما متن‌های مدل/کد/URL و عددهای لاتین با جهت کنترل‌شده نمایش داده شوند.
4. هر وضعیت با متن و آیکون/شکل همراه است؛ رنگ تنها راه اطلاع نیست.
5. Componentها از توکن semantic استفاده کنند؛ مقدار رنگ/فاصله در صفحه تکرارِ hard-coded نشود.
6. حرکت و جلوه باید معنای تعامل را تقویت کند؛ `prefers-reduced-motion` رعایت شود.

## 2. توکن‌های پایه

مقادیر تفصیلی رنگ در `COLOR_SYSTEM.md` و نوع/اندازه در `TYPOGRAPHY.md` است.

```text
color.canvas        #F5F6F8
color.surface       #FFFFFF
color.surface-muted #EFF1F5
color.text          #141925
color.text-muted    #5F687A
color.border        #E0E4EB
color.primary       #5149E8
color.primary-hover #3F38C9
radius.control      10px
radius.card         16px
radius.panel        22px
radius.pill         999px
space.base          4px
content.max         1280px
```

در CSS واقعی نام توکن‌ها باید semantic و قابل تم‌بندی باشد: `--color-text`, `--color-surface`, `--color-border`, `--color-action`, `--color-focus`, نه `--purple-1` در component.

## 3. فاصله و grid

مقیاس 4px: `4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80`. فاصله درون فرم/کارت 12–24، بین سکشن‌ها 48–80 و اطراف محتوای موبایل 16–20 است. فاصله‌های خاص فقط با دلیل و توکن اضافه شوند.

- Container دسکتاپ: حداکثر 1280px، با padding جانبی 32px (در صفحه‌های بسیار عریض content کش نیاید).
- Grid: 12 ستون دسکتاپ، 8 ستون تبلت، 4 ستون موبایل؛ gutter حدود 24px دسکتاپ و 16px موبایل.
- فهرست محصول: 4 کارت در عرض ≥1280، 3 در 1024–1279، 2 تبلت، در موبایل 2 کارت فقط وقتی هر کارت خواناست؛ زیر 360px یا card کم‌عرض به یک ستون تبدیل شود.
- فهرست/جدول مدیریتی از همان grid استفاده می‌کند اما density می‌تواند فشرده‌تر باشد؛ target و touch همچنان واضح.

Breakpoints دقیق و رفتار هر اندازه در `RESPONSIVE_DESIGN.md`.

## 4. Radius، border، shadow و elevation

- **Radius:** 8–10px برای کنترل/ورودی؛ 14–16px card؛ 20–24px hero/modal؛ pill فقط برای chip/status کوچک.
- **Border:** 1px خنثی برای مرزبندی؛ focus ring جدا و پررنگ؛ از border پررنگ در همه کارت‌ها پرهیز.
- **Elevation:** صفحه زمینه صاف؛ کارت معمولاً border بدون سایه؛ hover با سایه کوتاه نرم؛ popover و sticky panels سایه متوسط؛ dialog سایه قوی‌تر همراه backdrop. سایه جای border/کنتراست را نمی‌گیرد.
- همه سایه‌ها در تم تیره باید با مرز یا تغییر سطح جایگزین شوند؛ سایه سیاه روی سرمه‌ای کم‌اثر است.

## 5. لایه‌ها و رفتار

ترتیب پیشنهادی z-index: content 0؛ sticky header 20؛ dropdown/filter popover 40؛ mobile drawer 60؛ modal 80؛ toast/live feedback 100. Dialog باز، focus را نگه می‌دارد؛ popover زیر کنترل لنگر باز می‌شود؛ sticky cart bar نباید CTA یا cookie/privacy notice را بپوشاند.

تغییرهای کوتاه: 120–180ms برای color/opacity، 180–240ms برای drawer/modal. از انتقال موقعیت طولانی، auto-carousel یا animation ضروری برای فهم وضعیت استفاده نشود.

## 6. Component inventory

- **Global shell:** prototype notice، هدر، search، nav، breadcrumb، footer، mobile dock.
- **Commerce:** product card، price block، stock/warranty badge، compare control، favorite control، quantity stepper، cart line، order summary، filter chips, specification table.
- **Forms:** text/number/phone, password/OTP, select/combobox, checkbox/radio/switch, textarea, validation/help/error.
- **Feedback:** badge/status, inline alert, toast, skeleton, empty state, error retry, confirmation dialog, progress/stepper, tooltip.
- **Admin:** sidebar/topbar, metric card, data table/list, status timeline, audit note, filters, permission-gated action.

مشخصات تفصیلی هر component و state در `COMPONENT_SPECIFICATIONS.md`.

## 7. Component contract

هر component باید مشخص کند: purpose، variants، اندازه‌ها، prop/data assumptions، loading/empty/error/disabled، hover/focus/active، keyboard behavior، screen-reader name/announcement، responsive behavior و مثال منع مصرف. Component نباید از خود داده ساختگی به‌عنوان وضعیت واقعی بسازد. قیمت یا stock فقط از مدل ورودی نمایش داده می‌شود؛ timestamp/منبع در وضعیت مؤثر قابل دسترس است.

## 8. الگوی تعامل و وضعیت

- **Loading:** skeleton نزدیک به شکل محتوای واقعی؛ در عملیات کوتاه دکمه busy با label متنی؛ از spinner بی‌توضیح پرهیز.
- **Empty:** علت/نتیجه و یک اقدام قابل انجام (حذف فیلتر، شروع خرید، افزودن نشانی).
- **Error:** متن ساده و غیرسرزنشگر، شناسه پیگیری در خطاهای عملیاتی، retry امن؛ خطای پرداخت مبهم «در حال بررسی» است نه شکست.
- **Disabled:** دلیل کنار کنترل، در صورت امکان توضیح می‌دهد چرا (مثلاً «برای استعلام دوباره تلاش کنید»).
- **Focus:** حلقه مشخص، contrast مناسب و بدون حذف outline؛ focus style با hover جایگزین نمی‌شود.
- **Selected:** انتخاب فیلتر/مقایسه/روش ارسال، متن و نشانه غیررنگی دارد.

## 9. Layoutهای محصول

### Header عمومی
در دسکتاپ: ردیف utility محدود، سپس لوگوی placeholder، search مرکزی، ورود/مقایسه/علاقه‌مندی/سبد؛ ردیف ناوبری دسته. در موبایل: لوگو، جست‌وجوی قابل لمس، حساب و سبد؛ منو در drawer. در prototype نام فروشگاه انتخاب نشده و label خنثی است.

### Product card
گالری/تصویر بالا، برچسب آزمایشی/موجودی کنار تصویر، برند و مدل، 2–3 شاخص فنی کلیدی، قیمت با واحد، ضمانت کوتاه، دو کنترل secondary (علاقه‌مندی/مقایسه)، CTA روشن. توضیحات کامل، همه درگاه‌ها، نتایج آزمون و warranty exclusions به PDP منتقل می‌شوند.

### Product detail
تصویر و جزئیات خرید در بالای صفحه (desktop two-column)، انتخاب variant، price/stock/warranty، CTA؛ سپس navigation به مشخصات/درباره/FAQ، جدول مشخصات گروه‌بندی‌شده، محتوا/پشتیبانی و محصولات جایگزین. در موبایل CTA sticky پایین فقط پس از visible price/stock و با safe area؛ status همیشه کنار CTA است.

### Data-heavy admin
صف‌های کار با فیلتر/وضعیت و action row؛ تغییرهای مالی/موجودی در confirm dialog با before/after. جدول در موبایل کارت‌های فشرده یا چیدمان محدود، نه اسکرول افقی بی‌پایان.

## 10. تم‌ها

- P0 پیشنهادی: light only; tokens semantic و dark values آماده در `COLOR_SYSTEM.md`.
- Dark theme برای P1 قابل بررسی است؛ انتخاب natively/system preference یا toggle، نگهداری انتخاب و page coverage نیازمند تأیید مالک.
- Componentها نباید color literal مصرف کنند. عکس، chart, toast, focus, disabled و status برای هر تم جدا تست شوند.

## 11. Governance و versioning

- توکن/Component جدید با مسئله، نمونه، دسترس‌پذیری، backward compatibility و owner ثبت شود.
- تغییر اصلی versioned؛ حذف token تا استفاده‌اش صفر نشده ممنوع؛ prototype فقط نمونه و مرجع بصری است، نه package production.
- review هر component در viewport موبایل، RTL، keyboard و حالات loading/error؛ regression screenshot پس از انتخاب toolchain.

## 12. معیار تحویل Design System

- تمام صفحه‌های P0 از رنگ/تایپ/space/component مشترک استفاده کنند.
- هیچ status به رنگ تنها متکی نباشد؛ متن فارسی و model code خوانا بماند.
- حالت hover/focus/active/disabled و loading/empty/error مستند باشد.
- token contrast روی رنگ‌های اصلی با ابزار سنجیده شود؛ ratio در `COLOR_SYSTEM.md` نمونه و نیازمند تست نهایی در browser است.
- نسخه تیره با P1/open status مشخص و تصمیم مالک از پیشنهاد جدا باشد.