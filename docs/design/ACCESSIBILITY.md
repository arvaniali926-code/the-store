# Accessibility — دسترس‌پذیری طراحی

- **هدف پیشنهادی:** انطباق تجربه‌های اصلی با WCAG 2.2 AA؛ سطح و دامنه باید با QA تخصصی پیش از انتشار تأیید شود.
- **نسخه / تاریخ:** 1.0 / 2026-12-18
- **دامنه:** همه صفحات public، حساب، checkout، dialog و پنل مدیریت؛ فارسی/RTL و محتوای مختلط.

## 1. الزامات دیداری

- متن عادی contrast حداقل 4.5:1؛ متن بزرگ حداقل 3:1؛ اجزای کنترل/مرز ضروری حداقل 3:1 نسبت به همسایه. برای disabled و overlay نیز از نسبت قابل‌قبول/قابل‌تشخیص مطمئن شوید.
- رنگ تنها حامل وضعیت نیست؛ موجودی، پرداخت، خطا، تخفیف، انتخاب و progress متن/آیکون/شکل مستقل دارند.
- focus-visible ring ضخیم/واضح با فاصله از عنصر؛ هرگز outline را globally حذف نکنید. hover رنگی focus جایگزین نمی‌شود.
- متن 200% بزرگ شود و صفحه reflow کند؛ اطلاعات/عملیات از دست نروند، محتوا بریده یا در scroll دو‌جهته ناخواسته قفل نشود.
- کوچک‌ترین متن UI ترجیحاً 12–13px فقط برای metadata ثانویه؛ قیمت، وضعیت، form label و متن اصلی ≥14px.
- تصویر محصول alt کوتاه دارد؛ تصویر تزئینی alt خالی؛ تصویر حاوی متن ضروری، متن معادل مستقل.

## 2. Keyboard و focus

- تمام قابلیت‌ها با Tab/Shift+Tab، Enter، Space، Arrow keys و Escape مطابق الگوی component قابل استفاده‌اند.
- ترتیب focus با ترتیب دیداری و reading order RTL یکی است؛ focus trap فقط در dialog modal؛ پس از بستن، focus به trigger بازمی‌گردد.
- skip link به main؛ منو/search/filter/compare/gallery، form، table action و pagination قابل keyboard.
- کنترل hover-only، drag-only، swipe-only یا hover tooltip بدون tap/keyboard وجود ندارد.
- sticky header/CTA نباید focus target را بپوشاند؛ browser scroll هنگام focus عنوان را به زیر sticky header پنهان نکند.

## 3. صفحه‌خوان و semantics

- `lang="fa"`, `dir="rtl"`; landmarkهای header/nav/main/footer و headingهای مرتب.
- label واقعی برای همه inputها؛ placeholder label نیست؛ hint/error با `aria-describedby`؛ invalid با `aria-invalid`.
- icon-only button accessible name یکتا؛ state `aria-pressed`, `aria-expanded`, `aria-current` و control relation درست.
- autocomplete suggestion listbox، table header/row semantics، accordion button با expanded state؛ dialog عنوان و description.
- پیام‌های async: loading/status از `aria-live=polite`; خطای فوری `assertive` فقط در صورت ضرورت؛ toastهای تکراری screen reader را inundate نکنند.
- قیمت و واحد مثل یک مقدار خوانده شوند؛ از بازخوانی غیرطبیعی ارقام Persian/Latin پیشگیری و با NVDA/VoiceOver آزمایش شود.

## 4. RTL و متن فارسی/لاتین

- direction در سطح container کنترل شود؛ شناسه محصول، URL، مرجع پرداخت و Part Number با bidi isolation (`bdi`/equivalent) تا پرانتز/خط‌تیره جابه‌جا نشوند.
- آیکون‌های جهت‌دار فقط وقتی معنای حرکت دارند mirror شوند؛ آیکون برند/مدل/پخش/اتصال mirror نشود.
- برچسب فارسی کوتاه و دقیق؛ از واژه‌های «در حال بررسی» برای unknown، «تأییدشده نزد تأمین‌کننده» برای supplier-confirmed و «موجود در فروشگاه» برای on-hand استفاده شود؛ هم‌معنی‌های مبهم ممنوع.
- اعداد تومان و زمان/واحد قابل خواندن؛ استایل لاتین مانع ترتیب صحیح خوانش نشود.

## 5. فرم و خطا

- label دائمی، واحد/قالب و required واضح؛ required/error فقط با رنگ نشان داده نشود.
- متن خطا می‌گوید چه فیلدی و چگونه اصلاح شود؛ از رمز خطا/مقصر دانستن کاربر اجتناب.
- بعد از submit ناموفق، focus به summary خطا یا اولین فیلد خطادار؛ ورودی کاربر حفظ شود.
- کد OTP قابل paste/autofill و بازخوانی است؛ timer با متن و راه درخواست مجدد، نه صرفاً حلقه بصری.
- پرداخت نامشخص را به‌عنوان خطا/موفقیت قطعی اعلام نکنید؛ status قابل فهم، زمان update و اقدام بعدی دارد.

## 6. Touch و motor accessibility

- هدف حداقل 44×44 CSS px برای controls، فاصله برای جلوگیری از لمس ناخواسته و generous tap area.
- drag/slider جای ورودی عددی/دکمه plus-minus را نگیرد؛ compare reorder با دکمه جابه‌جایی هم قابل انجام باشد.
- confirmation برای عملیات برگشت‌ناپذیر/پراثر؛ Undo در عملیات غیرمالی و امن که امکان دارد.

## 7. Motion، رسانه و حواس

- رعایت `prefers-reduced-motion`; حذف shimmer و slide غیرضروری؛ هیچ autoplay خودکار ضروری نیست.
- transition کوتاه و غیرحرکت‌زای افراطی؛ status تغییر را با متن نیز announce کنید.
- ویدیو/صدای خودکار استفاده نشود؛ اگر در آینده باشد، کنترل stop/captions/transcript.
- تمرکز بصری با اندازه/وزن/فضا ساخته شود، نه blink، flash یا saturation دائم.

## 8. شناختی و محتوایی

- هر صفحه یک H1 و CTA اصلی؛ اصطلاح/مخفف فنی tooltip توضیحی دارد اما اطلاعات اصلی در متن/جدول است.
- checkout مرحله‌ای با progress/status؛ هزینه‌ها، تخفیف، واحد و نتیجه در همان scope خوانده شوند.
- محصول مشابه از جایگزین قطعی متمایز؛ guarantee یا supplier status با زبان صریح.
- پیام خطای stock/price، علت و مسیر ادامه (refresh/confirm/support) می‌دهد؛ کاربر به صفحه قبل بی‌اطلاع برنمی‌گردد.

## 9. نمودار، کارت و جدول

- chart رنگی دارای legend، جدول/متن و واحد است؛ داده مهم با hover tooltip تنها نمایش داده نشود.
- compare table row/column header مشخص؛ در موبایل card alternative semantic وجود دارد.
- table admin با keyboard قابل پیمایش؛ action menu نام‌گذاری؛ focus پس از تغییر row position مدیریت شود.
- image zoom قابل بستن با Escape و کنترل‌های واضح؛ swipe تنها مسیر گالری نیست.

## 10. ارزیابی و پذیرش

- تست خودکار axe یا ابزار معادل برای semantics/contrast پایه، سپس manual keyboard و screen reader.
- سناریوها: جست‌وجو، فیلتر، PDP، compare، favorite، cart/checkout، فرم/خطا، sign-in، tracking و admin role.
- ترکیب مرورگر/AT پیشنهادی بر اساس مخاطب: NVDA + Firefox/Chrome، VoiceOver + Safari/iOS، Android TalkBack + Chrome؛ نسخه‌ها در QA matrix تعیین.
- موانع بحرانی در checkout/login یا قیمت/stock باید پیش از release رفع شوند؛ issueها با معیار، browser/AT، مراحل، severity و owner ثبت شوند.
- نسبت‌های پالت در `COLOR_SYSTEM.md` محاسبه شده‌اند؛ کامپوزیت واقعی و UI نهایی هنوز آزمون نشده است.
