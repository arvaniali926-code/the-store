# معماری و زیرساخت — مأموریت‌های ۳ و ۴

- **وضعیت:** اسناد معماری Mission 3 همچنان پیشنهاد فنی‌اند؛ Mission 4 یک پیاده‌سازی محلیِ محدود برای کاتالوگ و ابزارهای حداقلی مدیر افزوده است. انتخاب میزبان، اجرای production و تأیید تجاری/حقوقی انجام نشده است.
- **تاریخ:** 2026-12-18
- **دامنه:** معماری منطقی فروشگاه تک‌مالک لپ‌تاپ، قواعد داده و امنیت، محیط‌های توسعه/آزمون، و پیاده‌سازی synthetic-only کاتالوگ Mission 4.
- **قاعدهٔ مهم:** این اسناد نه مجوز راه‌اندازی تجاری‌اند، نه انتخاب/خرید سرویس، و نه تأیید نهایی ADRها. این Mission هیچ قابلیتی برای inventory، supplier، سفارش، سبد، پرداخت، مشتری یا ارسال پیاده‌سازی نمی‌کند.

## مرزهای قطعی و مبنای کار

قیود ارث‌رسیده از اسناد محصول عبارت‌اند از فروشگاه تک‌مالک (نه marketplace و نه حساب فروشنده مستقل)، لپ‌تاپ نو چندبرندی، بازار آغازین ایران با فارسی/RTL و نمایش مشتری به تومان، تفکیک موجودی فیزیکی فروشگاه از گزارش/تأیید/تخصیص تأمین‌کننده، stale به‌معنای نامعلوم، محاسبهٔ مالی بدون binary float و snapshot تغییرناپذیر سفارش. سیاست‌های تجاری، حقوقی، پرداخت، تأمین، مرجوعی، بودجه، تیم و میزبان همچنان نیازمند تصمیم مالک‌اند.

Mission 2 prototype در `../design/prototype/` دست‌نخورده می‌ماند. طبق [بازبینی نهایی طراحی](../design/FINAL_DESIGN_REVIEW.md)، آن نمونه دادهٔ ساختگی و تعامل محلی دارد؛ نتیجهٔ آزمون آن به production، backend یا انطباق کامل WCAG تعمیم‌پذیر نیست.

## شانزده سند معماری

| # | سند | موضوع |
|---:|---|---|
| 1 | `README.md` | این نمایه، دامنه و وضعیت تصمیم‌ها |
| 2 | [نمای کلان معماری](architecture-overview.md) | زمینه، اجزای منطقی و مرز سامانه |
| 3 | [مرز ماژول‌ها](domain-boundaries.md) | ownership دامنه، وابستگی مجاز و جریان‌ها |
| 4 | [مدل داده](data-model.md) | موجودیت‌ها، ERD، snapshot و قواعد پایگاه داده |
| 5 | [تأمین و موجودی](inventory-and-supply.md) | bucketها، تازگی، دریافت، رزرو و عدم oversell |
| 6 | [پول و قیمت‌گذاری](money-and-pricing.md) | ریال/تومان، FX، rounding و قیمت تاریخی |
| 7 | [قرارداد API](api-contracts.md) | REST پیشنهادی، نسخه‌بندی، خطا و idempotency |
| 8 | [مدل تهدید و امنیت](security-threat-model.md) | دارایی، trust boundary، تهدید و کنترل |
| 9 | [محیط‌ها و انتشار](environments-and-deployment.md) | local تا production مفهومی و دروازه‌های انتشار |
| 10 | [توسعهٔ محلی](local-development.md) | Compose محدود به DB و پیش‌نیازهای اجرا |
| 11 | [کیفیت و آزمون](quality-and-testing.md) | هرم تست و معیارهای پذیرش آینده |
| 12 | [مشاهده‌پذیری و عملیات](observability-and-operations.md) | logs، metrics، alerts، backup و runbook |
| 13 | [مقیاس‌پذیری و کارایی](scalability-and-performance.md) | اهداف موقت، bottleneckها و triggerهای رشد |
| 14 | [بین‌المللی‌سازی](internationalization.md) | locale، بازار، ارز، RTL و دادهٔ فنی |
| 15 | [ارزیابی فناوری](technology-assessment.md) | ارزیابی candidate stack و جایگزین‌ها |
| 16 | [ثبت تصمیم‌ها و موارد باز](decision-register.md) | وضعیت هر پیشنهاد، وابستگی و approval لازم |

## ADRهای مستقل و نمودارها

- [فهرست ADRها](adr/README.md) — هر سند وضعیت `Proposed` یا `Open` دارد تا پذیرش مالک/تیم فنی با پیشنهاد اشتباه نشود.
- [نمودارها](diagrams/README.md) — منبع یگانهٔ Mermaid برای context، وابستگی ماژول، ERD، سفارش، موجودی، استقرار و مرز اعتماد.

## واژگان وضعیت

- **قید تأییدشده در اسناد محصول:** الزام صریح Mission 1/2 است؛ اجرای آن هنوز ساخته/آزموده نشده.
- **Proposed / پیشنهاد فنی:** گزینهٔ مرجح برای بررسی معماری؛ تا ثبت تأیید در ADR/تصمیم مالک، مصوبهٔ production نیست.
- **Open / باز:** اطلاعات یا تصمیم مالک/مشاور/تیم لازم است؛ سکوت به‌معنی تأیید نیست.
- **Deferred / به‌تعویق‌افتاده:** عمداً برای کاهش پیچیدگی انتخاب نشده؛ پیش از نیاز بازبینی می‌شود.
- **Out of scope / خارج از دامنه:** این مأموریت مجاز به ساخت/اتصال/انتشار آن نیست.

جزئیات دقیق وضعیت هر تصمیم در [ثبت تصمیم‌ها](decision-register.md) است. «پیشنهاد فنی» برای ریال، API یا stack هیچ‌یک تصمیم کسب‌وکار، حقوقی، ارائه‌دهنده یا هزینه محسوب نمی‌شود.

## پیاده‌سازی Mission 4 و محدودیت آزمون

اکنون `apps/web` شامل storefront فارسی و مسیر مدیر، و `apps/api` شامل API نسخه‌دار، احراز هویت/نقش مدیر، CRUD کاتالوگ، قیمت با history، مشخصات، publication workflow و مسیر امن media است. `apps/api/prisma` schema و migration دارد؛ seed فقط رکوردهای ساختگی می‌سازد. دمو از runner محلی PGlite در `tools/dev-pglite.mjs` استفاده می‌کند؛ فایل‌های runtime در `.local/` هستند و به Git افزوده نمی‌شوند. هیچ credential تجاری، PSP، SMS، carrier، supplier، مشتری، سفارش یا production config اضافه نشده است.

Docker/Compose در محیط این Mission نصب نیست؛ بنابراین Compose و migration روی PostgreSQL استاندارد اجرا/اعتبارسنجی بومی نشده‌اند. Migration روی PGlite محلی اجرا شده و Prisma schema validation/generation، typecheck، build و unit testها اجرا شده‌اند؛ این نتایج launch، backup، production readiness یا صحت رفتار PostgreSQL را ثابت نمی‌کنند. جزئیات در [توسعهٔ محلی](local-development.md) و [بازبینی Mission 4](mission-4-catalog-review.md) آمده است.

## منابع ورودی

- [نیازمندی‌های فنی محصول](../product/TECHNICAL_REQUIREMENTS.md)، [NFR](../product/NON_FUNCTIONAL_REQUIREMENTS.md)، [تصمیم‌های باز](../product/OPEN_DECISIONS.md)، [ریسک‌ها](../product/RISK_REGISTER.md)، [معیارهای پذیرش](../product/ACCEPTANCE_CRITERIA.md) و [نقشهٔ راه](../product/ROADMAP.md).
- اسناد طراحی در `../design/`؛ به‌ویژه [طراحی واکنش‌گرا](../design/RESPONSIVE_DESIGN.md)، [دسترس‌پذیری](../design/ACCESSIBILITY.md)، [تصمیم‌های طراحی](../design/DESIGN_DECISIONS.md) و [prototype](../design/prototype/index.html).

**گام بعدی:** بازبینی فنی و مالکانهٔ Mission 4 و تصمیم‌های باز D-02، D-08، D-17…D-25 و D-29. این شاخه چیزی را push، merge یا deploy نمی‌کند؛ Mission 5 خارج از دامنهٔ این کار است.
