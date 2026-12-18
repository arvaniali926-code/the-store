# Responsive Design — رفتار واکنش‌گرا و Mobile First

- **وضعیت:** breakpointها و رفتارهای پیشنهادی؛ با آزمون دستگاه/کاربر بازنگری شوند.
- **نسخه / تاریخ:** 1.0 / 2026-12-18
- **جهت پایه:** ابتدا صفحه کوچک، سپس ارتقا؛ هیچ عرضی با کوچک‌کردن ساده layout دسکتاپ تعریف نمی‌شود.

## 1. Breakpointها

| بازه viewport | نام | Grid و container پیشنهادی | رفتار کلی |
|---|---|---|---|
| 320–359px | موبایل کوچک | 4 ستون، gutter 12px، padding 16px | 1 ستون محصول، header بسیار فشرده، متن و CTA اولویت؛ هیچ جدول پهن اجباری |
| 360–479px | موبایل معمولی | 4 ستون، gutter 12–16px، padding 16px | کارت‌ها 1 ستون تا وقتی min-width حداقل 166px با متن خوانا تأمین شود؛ 2 ستون فقط با variant فشرده |
| 480–767px | موبایل بزرگ/landscape | 4 ستون، gutter 16px، padding 20–24px | 2 کارت در صورت حفظ CTA/spec؛ hero دو سطح یا media/text stack |
| 768–1023px | تبلت | 8 ستون، gutter 20px، padding 24–32px | navigation فشرده؛ 2–3 محصول؛ account/admin navigation به drawer |
| 1024–1279px | لپ‌تاپ | 12 ستون، gutter 24px، container fluid | desktop header؛ sidebar filters؛ 3 محصول؛ دو ستونه PDP |
| ≥1280px | دسکتاپ بزرگ | 12 ستون، max container 1280px، gutter 24–32px | 4 محصول؛ فضای حاشیه برای نفس‌کشیدن؛ متن خطی/hero محدود می‌ماند |

تست در 320px و zoom 200% الزامی است. breakpointها بر اساس minimum content width تغییر می‌کنند؛ از breakpoint device-name ثابت پرهیز.

## 2. رفتار layout عمومی

- **Header:** دسکتاپ لوگو، جست‌وجوی مرکزی، اکشن‌های حساب/مقایسه/علاقه‌مندی/سبد و nav؛ موبایل دو ردیف کوتاه با search قابل مشاهده و menu drawer. search نباید صرفاً آیکون بی‌label باشد.
- **Navigation:** desktop dropdown با کلیک/صفحه‌کلید؛ موبایل drawer با سطح/عنوان و close، بازگشت به scroll موقعیت قبلی.
- **Footer:** دسکتاپ ستون‌های policy/help؛ موبایل accordion با heading واقعی. لینک مجوز/نشان فقط اگر معتبر باشد.
- **Content width:** متن مقاله و سیاست max-width خوانا؛ جدول فنی full width تا حد نیاز؛ container را روی نمایشگر فوق‌عریض به کل عرض نکشانید.

## 3. صفحه اصلی

- Desktop hero دو ستون: copy/CTA و تصویر؛ tablet media می‌تواند به بالای text برود؛ mobile ترتیب متن/CTA سپس تصویر یا تصویر کادرشده، طبق تست.
- دسته‌های کاربردی در row scrollable با label، نه 8 card ریز؛ row دارای focus/scroll indicator.
- Product row چهار/سه کارت دسکتاپ، دو یا یک کارت در موبایل بر اساس min width؛ از carousel خودکار پرهیز.
- بلوک اعتماد/راهنما در mobile به کارت کوتاه stack شود؛ footer عمودی.

## 4. کاتالوگ، search و فیلتر

- Desktop: filter sidebar ثابت/قابل collapse با active count؛ results toolbar و grid.
- Tablet: filter sheet/drawer؛ در صورت عرض کافی 2–3 ستون.
- Mobile: نوار نتیجه + دو کنترل «فیلترها» و «مرتب‌سازی»؛ فیلتر در bottom sheet یا full-height sheet؛ در UI نهایی می‌توان draft/apply با clear جدا را پس از تست انتخاب کرد؛ focus پس از بستن به trigger برگردد. Prototype فعلی count/result نمونه را live preview می‌کند و دکمه «نمایش N مدل» sheet را می‌بندد.
- Query و filter state قابل share از URL؛ back/forward مرورگر انتخاب را بازسازی کند.
- Search suggestions تمام عرض و با keyboard قابل حرکت؛ روی موبایل صفحه/overlay اختصاصی با close واضح.
- کارت محصول موبایل: max دو spec، نام حداکثر چند خط، قیمت/وضعیت هم‌گروه؛ CTA و badge در عرض کم زیر تصویر؛ compare/favorite icon hit area بزرگ.

## 5. PDP، گالری و مقایسه

- **PDP Desktop:** گالری 5–6 ستون و purchase panel 6–7 ستون؛ price/status/warranty/CTA در پنل اول.
- **PDP Mobile:** تصویر تمام عرض ولی نسبت ثابت؛ swipe با دکمه prev/next و شمارنده؛ thumbnails به scroll row؛ قیمت/status نزدیک CTA؛ sticky CTA فقط پس از عبور از بخش خرید و با safe-area. مشخصات در گروه/accordion و مهم‌ترین موارد اول.
- **Compare Desktop:** جدول با header محصول sticky و گروه مشخصات.
- **Compare Mobile:** دو حالت انتخابی: کارت‌های محصول با tab/selector یا جدول افقی با ستون label ثابت؛ هر دو نام‌گذاری صفحه‌خوان، نشانه scroll و بدیل بدون swipe دارند. اطلاعات/قیمت حیاتی در دسترس بدون zoom.

## 6. حساب، فرم و checkout

- فرم‌ها از دو/سه ستون دسکتاپ به یک ستون موبایل تبدیل؛ ترتیب tab منطقی باقی بماند؛ فیلدهای وابسته (استان/شهر) مرحله‌ای ولی بدون پاک‌کردن ورودی.
- Checkout desktop می‌تواند form + order summary دو ستون؛ mobile مراحل کوتاه، summary collapsible و total ثابت/مشهود؛ CTA هیچ فیلدی را نپوشاند.
- آدرس به کارت قابل انتخاب با جزئیات کافی؛ انتخاب/ویرایش از هم جدا.
- نتیجه پرداخت در موبایل status و شماره سفارش در ابتدای view؛ خطای نامشخص با success/failure اشتباه نشود.
- OTP/password input از autofill/clipboard بهره ببرد؛ keyboard روی فیلد عددی و دکمه‌ها به viewport ثابت باشند.

## 7. Admin responsive

- Desktop: sidebar، table، filter toolbar و detail pane؛ اجرای کارهای انبوه/مالی روی viewport عریض اولویت دارد.
- Tablet: sidebar به drawer، table ستون کم‌اهمیت را hide می‌کند یا به row detail می‌رود؛ bulk action بعد از انتخاب مشخص.
- Mobile: read/monitor و ثبت عملیات ساده؛ ردیف‌ها به label/value cards. مالی، refund، stock adjustment و role change نیازمند confirm، audit summary و re-auth؛ ویرایش چندرکورد/ساخت schema بهتر است desktop preferred.
- هیچ PII یا مبلغ از screen با overflow نامرئی/scroll افقی پنهان نشود؛ row tap روی موبایل با button مستقل برای action.

## 8. Orientation و ورودی

- portrait و landscape؛ sticky controls، keyboard بازشده، iOS safe area و Android keyboard بررسی شوند.
- لمس حداقل 44×44px؛ فاصله مناسب کنترل‌های destructive از primary.
- pointer fine/hover تنها enhancement؛ focus/active/tap state معادل دارد.
- توجه به reduced motion، forced colors/high contrast mode، text enlarge و browser zoom.

## 9. ماتریس آزمون پیشنهادی

1. 320×568: header، card، filter drawer، error form و modal.
2. 390×844: home/search/PDP/cart/checkout با keyboard/scroll.
3. 430×932: دوستونه کارت فقط اگر خوانایی حفظ شود؛ گالری و sticky CTA.
4. 768×1024: تبلت portrait، compare، account/admin navigation.
5. 1024×768: laptop، checkout دو ستون و پنل admin.
6. 1440×900+: header/hero/container و جدول compare.

در هر viewport حالت loading/empty/error، RTL، فارسی-لاتین، قیمت طولانی، model/Part Number و content بلند بررسی شود.