# Color System — سامانه رنگ

- **وضعیت:** پالت پیشنهادی برای بازبینی؛ مالک رنگ برند را تأیید نکرده است.
- **نسخه / تاریخ:** 1.0 / 2026-12-18
- **معنا:** نیلی الکتریکی = اقدام/انتخاب، سرمه‌ای/جوهر = دقت، زمینه روشن = خوانایی، کهربایی = توجه محدود.

## 1. پالت روشن (پیشنهاد P0)

| Token | Hex | نقش |
|---|---|---|
| `canvas` | `#F5F6F8` | زمینه اصلی، صفحه‌های public |
| `surface` | `#FFFFFF` | card، form، dialog |
| `surface-muted` | `#EFF1F5` | inset، field، row hover خنثی |
| `surface-raised` | `#FFFFFF` | popover/modal با border/shadow |
| `text-primary` | `#141925` | عنوان/متن اصلی |
| `text-secondary` | `#5F687A` | توضیح، metadata قابل خواندن |
| `text-disabled` | `#4A5261` | متن کنترل غیرفعال؛ روی زمینه نمونه `#C5C7D5` نیز ≥4.5:1 |
| `border` | `#E0E4EB` | مرزهای کم‌تأکید |
| `border-strong` | `#AAB2C0` | جداکننده/مرز input پررنگ |
| `action` | `#5149E8` | دکمه اصلی/لینک/انتخاب |
| `action-hover` | `#3F38C9` | hover/pressed action |
| `action-tint` | `#EEEDFF` | پس‌زمینه انتخاب خفیف |
| `focus` | `#2B6DE9` | focus ring با فاصله روشن |
| `accent-warm` | `#A35B16` | جزئیات برجسته محدود، نه متن روی سفید بدون آزمون |

## 2. رنگ وضعیت

| نقش | متن/آیکون | زمینه | استفاده |
|---|---|---|---|
| Success | `#17664F` | `#EAF6F1` | پرداخت تاییدشده، موجودی فیزیکی تاییدشده، تکمیل |
| Warning | `#8A5310` | `#FFF3DD` | نیازمند استعلام، احتمال تاخیر، هشدار غیرنهایی |
| Danger | `#A3323B` | `#FCEDEE` | خطای قابل اقدام، خطرناک، رد یا failed قطعی |
| Info | `#245A8D` | `#EAF3FC` | اطلاع‌رسانی/در حال پردازش |
| Neutral | `#4F5869` | `#F0F2F5` | draft، unknown، disabled/بدون وضعیت قطعی |

«نامعلوم/درحال بررسی» با warning یا neutral نمایش شود، نه سبز یا success؛ status متن و icon دارد. `Success` فقط برای موجودی فیزیکی کنترل‌شده فروشگاه است. گزارش/تأیید تأمین‌کننده، تخصیص دریافت‌نشده و stale/unknown برچسب‌های متنی جدا، منبع/زمان و CTA متناسب دارند؛ هیچ‌کدام فقط از رنگ استنباط نمی‌شوند. تخفیف در صورت واقعی بودن می‌تواند accent گرم داشته باشد؛ رنگ قرمز صرفاً برای اغوا/فشار فروش استفاده نشود.

## 3. Dark theme پیشنهادی (برای P1)

| Token | Hex | نقش |
|---|---|---|
| `dark-canvas` | `#12151E` | زمینه |
| `dark-surface` | `#171D2B` | card |
| `dark-surface-raised` | `#20283A` | popover/dialog |
| `dark-border` | `#394257` | مرز قابل دید |
| `dark-text-primary` | `#F4F5FA` | متن اصلی |
| `dark-text-secondary` | `#AEB7C8` | متن ثانویه |
| `dark-action` | `#AAA5FF` | link/action |
| `dark-action-text` | `#17153B` | متن روی دکمه accent روشن |
| `dark-success` | `#83D0B1` | status success |
| `dark-warning` | `#F1C06C` | status warning |
| `dark-danger` | `#F18C92` | status danger |
| `dark-info` | `#90C2F3` | status info |

تیره، در انتشار اول پیشنهاد پیش‌فرض نیست. آن را فقط پس از طراحی status, chart, product image, focus, disabled و فرم‌ها به‌صورت کامل فعال کنید؛ invert خودکار کل صفحه کافی نیست.

## 4. Contrast check نمونه

با محاسبه نسبی sRGB برای نمونه پالت (نه جایگزین تست صفحه واقعی):

- `text-primary #141925` روی سفید: **17.57:1**.
- `text-secondary #5F687A` روی سفید: **5.60:1**.
- `action #5149E8` روی سفید: **6.06:1**؛ متن سفید روی این action: **6.06:1**.
- `action-hover #3F38C9` با سفید: **8.01:1**.
- متن status روی زمینه status: success **6.21:1**؛ warning **5.75:1**؛ danger **6.01:1**؛ info **6.41:1**.
- `text-disabled #4A5261` روی پس‌زمینهٔ disabled نمونه `#C5C7D5`: **4.68:1** (نمونهٔ طراحی؛ WCAG برای کنترل disabled الزام نسبت متن ندارد).
- `dark-text-primary #F4F5FA` روی `#171D2B`: **15.47:1**؛ `dark-text-secondary #AEB7C8` روی آن: **8.35:1**؛ `dark-action #AAA5FF` روی dark canvas: **8.28:1**.

نسبت‌ها از رنگ‌های انتخاب‌شده محاسبه شده‌اند؛ opacity، overlay، عکس، hover یا ترکیب واقعی ممکن است آن‌ها را پایین آورد. هدف WCAG 2.2 AA است: متن عادی حداقل 4.5:1 و متن بزرگ حداقل 3:1؛ مرز/آیکون مؤثر حداقل 3:1 نسبت به سطح مجاور. هر جفت رنگ جدید یا composited باید دوباره سنجیده شود. این جدول، audit زمینه‌محور CSS prototype یا تأیید انطباق WCAG نیست؛ گرادیان‌ها، سطوح نیمه‌شفاف، stateهای کنترل و پس‌زمینه‌های واقعی باید در مرورگر به‌طور جداگانه ارزیابی شوند.

## 5. قواعد semantic

- دکمه primary تنها یک action اصلی در هر بخش خرید؛ secondary outline/neutral؛ destructive از danger استفاده کند.
- متن لینک، مرز و focus را از body جدا کنید؛ لینک فقط با رنگ distinguished نباشد (underline یا indicator).
- disabled را با opacity خیلی کم که کنتراست را غیرقابل‌خواندن می‌کند نشان ندهید؛ disabled state باید قابل تشخیص و دلیل در دسترس باشد.
- background tint با متن semantic همان status جفت شود؛ متن status روی سفید هم باید ratio AA داشته باشد.
- موجودی: success فقط برای موجودی فیزیکی کنترل‌شده فروشگاه؛ report/verified/allocated تأمین‌کننده با label/source/time مستقل و info/warning؛ stale/unknown با warning/neutral و نیاز به استعلام. `ناموجود` text/icon neutral یا danger بر اساس امکان اقدام. هیچ رنگی به‌تنهایی نوع موجودی را تعیین نکند.

## 6. دستورالعمل اجرای UI

مقادیر بالا در `:root` و `[data-theme="dark"]` به‌صورت token تعریف شوند؛ component فقط semantic token مصرف کند. در prototype CSS همین palette پیاده می‌شود. وضعیت نمایش نام/لوگو یا هر badge تجاری به مالک وابسته است، نه رنگ سیستم.