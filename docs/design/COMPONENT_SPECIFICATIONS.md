# Component Specifications — مشخصات اجزای رابط

- **وضعیت:** مشخصات طراحی پیشنهادی؛ بر اساس توکن‌های `DESIGN_SYSTEM.md`
- **نسخه / تاریخ:** 1.0 / 2026-12-18
- **قاعده داده:** هر محتوای واقعی از داده منتشرشده می‌آید؛ prototype با برچسب دائمی «آزمایشی» مشخص است.

برای هر component باید semantic HTML، نام دسترس‌پذیر، focus و stateها حفظ شوند. اندازه‌های نهایی پس از prototype usability test قابل تنظیم‌اند؛ حداقل لمسی هدف 44×44 CSS px است.

## 1. دکمه‌ها و کنترل‌های عمل

### Button
- **Variants:** Primary (اقدام اصلی)، Secondary (اقدام کم‌ریسک موازی)، Tertiary/Ghost، Destructive، Link. بیش از یک primary هم‌رتبه در یک card/مرحله قرار نگیرد.
- **Sizes:** compact 36px فقط در ابزارهای مدیریتی غیرلمسی؛ default 44px؛ commerce primary حداقل 48px. padding افقی 16–24px.
- **Stateها:** default، hover (رنگ/سایه کوچک)، focus-visible (outline دو لایه)، pressed (کاهش elevation/رنگ)، disabled (قابل تشخیص، tooltip/متن علت)، loading (spinner + نام action حفظ؛ double submit مسدود).
- **تعامل:** در فرم submit واقعی، لینک برای navigation؛ nested button/link داخل یکدیگر ممنوع. label فعل‌محور، یک خط یا wrap کنترل‌شده.
- **موبایل:** CTA اصلی تمام‌عرض در checkout/PDP در صورت نیاز؛ touch target ≥44px؛ safe-area برای sticky CTA.

### Icon button
- hit area 44×44px حتی اگر glyph 18–20px باشد؛ `aria-label` دقیق، tooltip فقط کمکی؛ focus ring؛ disabled semantics. علاقه‌مندی/مقایسه وضعیت selected با `aria-pressed` و متن/شکل غیررنگی نشان دهند.

## 2. جست‌وجو و فرم

### Search field
- جعبه 48–52px، آیکون search، placeholder کوتاه، دکمه پاک‌کردن پس از ورود، label دسترس‌پذیر. `role=search`; suggestion popup با `listbox/option` و arrow key، Escape و focus مدیریت‌شده.
- متن فارسی/لاتین، نیم‌فاصله و کد مدل؛ autocomplete خاموش/روشن طبق حریم و تصمیم فنی. Loading جدا از نتیجه؛ نتیجه zero/no suggestion راهنمای بعدی.

### Input / text area
- label بیرون فیلد و دائمی؛ hint مستقل؛ error با متن و شناسه مرتبط (`aria-describedby`, `aria-invalid`). Border پیش‌فرض حداقل 1px، focus روشن، error همراه icon/text، disabled نه صرفاً opacity.
- height پیش‌فرض 48px؛ textarea ارتفاع متناسب؛ `autocomplete`, `inputmode`, `type`, max length/format معنایی.
- شماره تلفن، کدپستی و OTP با ورودی موبایل مناسب. کد تأیید تک‌فیلدی با امکان paste/autofill؛ چند کادر صرفاً اگر screen reader/keyboard درست عمل کنند.

### Select / Combobox
- label، گزینه انتخاب‌شده، باز/بسته/empty/error/loading states؛ keyboard arrows/Enter/Escape؛ جست‌وجو برای فهرست طولانی؛ popover در viewport می‌ماند.
- استان/شهر وابسته: loading گزینه شهر، خالی تا انتخاب استان، خطای lookup و manual fallback طبق policy.

### Checkbox / radio / switch
- hit target شامل label؛ checkbox برای چندانتخاب/پذیرش، radio برای انتخاب تک‌گزینه‌ای، switch برای تنظیم boolean که فوراً اثر می‌گذارد. لازم است label وضعیت و توضیح مستقل باشد.
- checked/unchecked/indeterminate/disabled/focus؛ صفحه‌کلید و screen reader متن دقیق.

### Form feedback
- خطای validation نزدیک فیلد و خلاصه خطا در submit ناموفق؛ focus به اولین خطا منتقل می‌شود، نه اینکه صرفاً scroll بی‌توضیح انجام شود.
- موفقیت ذخیره با پیام کوتاه؛ unsaved changes قبل از خروج از صفحه قابل تشخیص.

## 3. Badge و status

- Badge کوچک pill یا rect با آیکون/علامت و متن؛ ارتفاع پیشنهادی 24–28px؛ متن ضروری کمتر از 12px نباشد.
- واژگان وضعیت کالا **جدا و غیرقابل‌جمع** باشند: `موجود در فروشگاه` فقط موجودی فیزیکی شمارش‌شده؛ `گزارش تأمین‌کننده` فقط گزارش اولیه؛ `تأییدشده نزد تأمین‌کننده` گزارش تازه‌ای که منبع تأیید کرده، ولی هنوز کالای فروشگاه نیست؛ `اختصاص‌یافته از تأمین‌کننده` تخصیص/رزرو منبع، نه کالای دریافت‌شده؛ `داده کهنه / موجودی نامعلوم` نیازمند استعلام تازه. وضعیت رزروشده، قرنطینه و در راه نیز bucket مستقل‌اند. گزارش/تأیید/تخصیص تأمین‌کننده هرگز با موجودی فیزیکی فروشگاه جمع یا هم‌معنا نشود.
- **Status variantها:** موجودی فروشگاه (success + label)، گزارش/تأیید تأمین‌کننده (info/warning + label و source/timestamp)، تخصیص‌داده‌شده اما دریافت‌نشده (warning + label)، نیازمند استعلام/منقضی (warning/neutral + label)، ناموجود (neutral + label)، پرداخت نامشخص (info + label)، شکست قطعی (danger + label).
- منبع و زمان تازگی در tooltip تنها پنهان نشود؛ جزئیات مهم کنار price/CTA قابل دیدن یا inline بازشدنی باشد. اگر منبع stale/unknown است یا قیمت/موجودی تأیید نشده، خرید قطعی/پرداخت فعال نمی‌شود؛ CTA فقط مسیر استعلام/بازبینی است.
- Prototype برای هر دسته status از متن و مقدار ساختگی استفاده کند؛ هیچ گزارش، تأیید، تخصیص یا timestamp ساختگی قابل برداشت به‌عنوان feed واقعی نباشد.
- برچسب promo صرفاً در صورت مقدار/مبنای معتبر؛ `پرفروش`/`پیشنهاد ویژه` بدون تأیید data/campaign مجاز نیست.

## 4. Product Card و Price block

### Card anatomy

1. قاب تصویر 4:3 یا 5:4؛ background neutral، `object-fit: contain` برای عکس محصول؛ اندازه رزرو شود تا CLS رخ ندهد.
2. Overlay کنترل مقایسه/علاقه‌مندی با hit area؛ label برای تصویر.
3. برند/مدل با دو خط مجاز؛ دقیقاً مدل variant، شناسه در subtext؛ title بیش از 2 خط clamp نشود اگر محتوای مهم را حذف می‌کند.
4. حداکثر 3 attribute منتخب (CPU/GPU/RAM/display بسته به کاربری)، با نام/واحد یا icon همراه label.
5. price، تخفیف مستند، واحد تومان و اطلاعات زمان/منبع در صورت تازگی اهمیت‌دار.
6. stock/warranty badge و CTA. CTA برای stock stale اجازه خرید قطعی ندهد.

### Stateها

- Default; hover/focus card جدا از کنترل‌های داخلی؛ selected-for-compare outline/checkbox; favorited state؛ loading skeleton؛ missing image placeholder؛ unavailable/archived با CTA مناسب؛ outdated quote با پیام «نیازمند بررسی».
- ارتفاع card در یک grid هم‌سطح؛ قیمت و CTA هم‌تراز؛ محتوای فارسی/کد model isolation دارد.
- موبایل: تصویر و قیمت باید خوانا بمانند؛ 2 ستون فقط اگر نام/قیمت/وضعیت در عرض موجود جا شوند، وگرنه 1 ستون.

### Price block

- مقدار برجسته با tabular numerals؛ واحد کنار آن؛ تخفیف قبل/بعد و تاریخ اعتبار در صورت واقعی؛ قیمت نامعتبر hidden/disabled.
- تغییر قیمت، «قیمت هنگام مشاهده» را قطعی معرفی نمی‌کند؛ checkout price revalidate دارد.
- در prototype همه قیمت‌ها با واژه «نمونه» و banner سراسری آزمایشی نمایش داده می‌شوند.

## 5. مشخصات فنی، فیلتر و مقایسه

### Specification table
- بخش‌بندی: پردازنده، گرافیک، حافظه، نمایشگر، باتری/وزن، درگاه/شبکه، سیستم/نرم‌افزار، ضمانت/اقلام. نام فارسی، مقدار، واحد، منبع/توضیح در صورت نیاز.
- مقدار خالی «اطلاعات ثبت نشده»؛ صفر برای unknown استفاده نشود. جدول semantic `th/scope`, row headers، خوانا در zoom.

### Filter chips + filter panel
- Desktop: sidebar (نه accordion طولانی همیشگی) با عنوان هر facet، تعداد نتیجه/بازه، apply فوری برای cheap facets یا CTA «اعمال» برای قیمت/شمارش گران.
- Mobile: bottom sheet/full-height drawer؛ شمار انتخاب و «پاک‌کردن همه»، focus containment و برگشت focus به دکمه. Prototype فعلی count/result را live-preview می‌کند و «نمایش N مدل» sheet را می‌بندد؛ draft/apply نهایی برای محصول واقعی پس از آزمون انتخاب شود.
- Selected filter chip با نام قابل فهم و remove button مستقل؛ بودجه به تومان مشخص.

### Compare table
- حداقل دو محصول؛ header sticky (طبق دسترس‌پذیری) و یک ستون label؛ گروه‌بندی مشخصات، highlight تفاوت اختیاری، unknown label، حذف/افزودن و CTA.
- Mobile: مقایسه card-by-card با کنترل انتخاب محصول، swipe آزاد نباشد تنها مسیر؛ ردیف قابل دسترسی keyboard؛ مقایسه price/status با stamp.

## 6. Dropdown, popover و tooltip

- Dropdown برای action/menu کوتاه، keyboard roving/arrow keys؛ trigger با `aria-expanded`/`aria-controls`.
- Popover برای filter/help کوتاه، به viewport-aware position؛ خارج‌کلیک/Escape باعث بستن مطابق الگو؛ focus سرگردان نشود.
- Tooltip فقط توضیح ثانویه کوتاه روی hover/focus؛ محتوا در موبایل با tap یا hint قابل دسترس؛ اطلاعات حیاتی موجودی/ضمانت در tooltip تنها قرار نگیرد.

## 7. Modal, Dialog و Drawer

- عنوان، توضیح، action primary و close واضح؛ backdrop، focus trap/restore، Escape طبق خطر عملیات، initial focus مناسب؛ dialog را برای عملیات خطرناک استفاده کنید، نه هر اطلاع ساده.
- confirmation dialog قبل/بعد و اثر عملیات (لغو سفارش، refund، تعدیل stock) را نشان دهد؛ دکمه danger روشن.
- Mobile dialog در صورت طولانی‌شدن به full-screen sheet؛ دکمه بستن و safe-area.
- drawer سبد/منو، role/label، close control، backdrop و body scroll management؛ content قابل پیمایش باشد.

## 8. Toast, alert و notification

- Toast فقط نتیجه کوتاه/غیرحیاتی؛ موفقیت یا ذخیره کوتاه؛ auto-dismiss زمان کافی و pause on hover/focus؛ `aria-live=polite` برای status.
- خطای پرداخت/نامشخص یا هشدار از دست‌دادن داده در inline alert/persistent panel، نه toast که محو می‌شود.
- اعلان‌ها شامل عنوان، متن، زمان، خوانده/نشده و اقدام؛ notification تراکنشی با تبلیغاتی هم‌نوع طراحی نشود.

## 9. Loading, skeleton, empty و error

- Skeleton ساختار content را تقلید کند، shimmer ملایم یا بدون حرکت؛ `aria-hidden` و status متن در لایه مناسب.
- Empty state: آیکون line، عنوان کوتاه، علت، CTA. مثال: سبد خالی، نتیجه صفر، بدون سفارش، بدون علاقه‌مندی، گزارش بدون داده، پنل تأمین خالی.
- Error state: معلوم باشد خطای ورودی، سرویس، permission یا stock check است؛ retry امن و شناسه پیگیری در عملیات؛ stack/PII/secret نمایش داده نشود.
- Offline/provider outage: زمان آخرین داده/محدودیت را نشان دهید؛ اقدام حساس غیرقابل‌تأیید را block کنید.

## 10. Navigation و pagination

- Link state hover/visited/focus؛ menu activation با tap/click، نه hover-only؛ `aria-current=page`.
- Breadcrumb از parent واقعی؛ صفحه‌بندی button/link قابل نام‌گذاری، صفحه فعلی مشخص، focus بعد از change مدیریت شود.
- Bottom navigation فقط 4–5 مقصد پرکاربرد، label و icon؛ حالت فعال text/indicator دارد.

## 11. Admin data table و metric card

- Header ستون، sort state، filter summary، row action، pagination؛ empty/no permission/error مشخص.
- PII/financial columns براساس role؛ export جداگانه با confirm/audit. در موبایل row به card با label/value بدل شود.
- Metric card تعریف/بازه/data freshness و لینک detail دارد؛ chart رنگی با legend، pattern/label جایگزین رنگ.

## 12. Iconography

- یک خانواده خطی واحد با stroke 1.75–2px، گوشه‌های هماهنگ، grid 24px؛ آیکون‌ها از family open source منتخب یا set اختصاصی پس از مجوز.
- آیکون arrow جهت‌دار در RTL بر اساس معنای حرکت mirror شود؛ play/brand logo/USB/currency به‌طور کور mirror نشوند.
- آیکون بدون label فقط برای عمل استاندارد و دارای accessible name؛ status و form error با icon + text.

## 13. کنترل کیفیت component

برای هر component: test snapshot روشن/تیره (dark بعد از تصویب)، viewportهای کوچک، keyboard، screen reader name, zoom 200%, reduced motion, long Persian text, Latin SKU, loading/error/empty/disabled و contrast اجرا شود. Visual regression فقط وقتی toolchain مشخص شد.
