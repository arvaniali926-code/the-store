# معماری و زیرساخت — مأموریت‌های ۳ تا ۶

- **وضعیت:** اسناد معماری Mission 3 همچنان پیشنهاد فنی‌اند؛ Mission 4 کاتالوگ، Mission 5 مدیریت محلی تأمین/موجودی، Mission 6 storefront، Mission 7 حساب/سبد/رزرو آزمایشی و Mission 8 زیرساخت محلی پرداخت شبیه‌سازی‌شده/ارسال/پس از فروش را پیاده کرده‌اند. انتخاب میزبان، اجرای production و تأیید تجاری/حقوقی انجام نشده است.
- **تاریخ:** 2026-12-18
- **دامنه:** معماری منطقی فروشگاه تک‌مالک لپ‌تاپ، قواعد داده و امنیت، و پیاده‌سازی محلی کاتالوگ، مدیریت تأمین‌کننده، ledger موجودی و تجربهٔ عمومی مشتری در Mission 4–7.
- **قاعدهٔ مهم:** این اسناد نه مجوز راه‌اندازی تجاری‌اند، نه انتخاب/خرید سرویس، و نه تأیید نهایی ADRها. Mission 8 تنها simulator پرداخت و برچسب‌های حمل‌ونقل محلی دارد؛ هیچ پول واقعی، سرویس حمل واقعی یا اعلان بیرونی در کار نیست.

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
| 10 | [توسعهٔ محلی](local-development.md) | runner PGlite، seed و پیش‌نیازهای اجرا |
| 11 | [کیفیت و آزمون](quality-and-testing.md) | هرم تست و معیارهای پذیرش آینده |
| 12 | [مشاهده‌پذیری و عملیات](observability-and-operations.md) | logs، metrics، alerts، backup و runbook |
| 13 | [مقیاس‌پذیری و کارایی](scalability-and-performance.md) | اهداف موقت، bottleneckها و triggerهای رشد |
| 14 | [بین‌المللی‌سازی](internationalization.md) | locale، بازار، ارز، RTL و دادهٔ فنی |
| 15 | [ارزیابی فناوری](technology-assessment.md) | ارزیابی candidate stack و جایگزین‌ها |
| 16 | [ثبت تصمیم‌ها و موارد باز](decision-register.md) | وضعیت هر پیشنهاد، وابستگی و approval لازم |
| 17 | [پرداخت، ارسال و پس از فروش Mission 8](payments-shipping-after-sales.md) | وضعیت‌ها، adapter محلی، APIها، audit و محدودیت‌ها |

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

## پیاده‌سازی Mission 4/5 و محدودیت آزمون

`apps/web` شامل storefront فارسی، پنل کاتالوگ و دو بخش مدیریتی تأمین‌کنندگان/موجودی است. `apps/api` شامل API نسخه‌دار، نشست/RBAC/CSRF موجود، CRUD کاتالوگ، supplier categories/offers/private cost history، snapshotهای دستی، inventory balance/ledger، discrepancy، alert rules و public availability status است. Schema/migrationهای Prisma در `apps/api/prisma` هستند؛ seed فقط کاتالوگ ساختگی می‌سازد و supplier/stock/cost/snapshot آزمایشی seed نشده‌اند. دمو از PGlite محلی در `tools/dev-pglite.mjs` استفاده می‌کند؛ فایل‌های runtime در `.local/` و خارج از Git‌اند.

هیچ supplier واقعی، import، credential، PSP/حمل‌کنندهٔ واقعی، SMS/email/Telegram/webhook، production config، deployment یا سرویس پولی اضافه نشده است. حساب/سفارش، رزرو، پرداخت محلی شبیه‌سازی‌شده، ثبت بسته و خدمات پس از فروش در این checkout حاضرند؛ fee حمل در سفارش جمع نمی‌شود و سیاست مرجوعی/گارانتی باز است. `SupplierSourceAdapter` فقط interface آینده است؛ availability عمومی مقدار داخلی یا supplier/cost detail نمی‌دهد. جزئیات policy, fail-closed, status و مالکیت در [تأمین و موجودی](inventory-and-supply.md)، [مدل داده](data-model.md)، [قرارداد API](api-contracts.md) و ADRهای 0009–0011 است.

Docker/Compose در محیط این Mission نصب نیست؛ بنابراین migration روی PostgreSQL واقعی اجرا/تأیید نشده است. در 2026-12-18 migration/seed با runner PGlite smoke شد؛ Prisma validate/generate، typecheck، تست‌های API/Web، build و HTTP smoke اجرا شده‌اند. اجرای مرورگر و axe برای بخش‌های مدیریتی Mission 5 نیز به‌طور هدفمند انجام شد؛ جزئیات و محدودیت‌ها در [کیفیت و آزمون](quality-and-testing.md)، [توسعهٔ محلی](local-development.md) و [راهنمای عملیات M5](../operations/supplier-inventory.md) است. این شواهد production readiness، backup/restore، migration deployment یا رفتار قطعی PostgreSQL را ثابت نمی‌کنند.

## منابع ورودی

- [نیازمندی‌های فنی محصول](../product/TECHNICAL_REQUIREMENTS.md)، [NFR](../product/NON_FUNCTIONAL_REQUIREMENTS.md)، [تصمیم‌های باز](../product/OPEN_DECISIONS.md)، [ریسک‌ها](../product/RISK_REGISTER.md)، [معیارهای پذیرش](../product/ACCEPTANCE_CRITERIA.md) و [نقشهٔ راه](../product/ROADMAP.md).
- اسناد طراحی در `../design/`؛ به‌ویژه [طراحی واکنش‌گرا](../design/RESPONSIVE_DESIGN.md)، [دسترس‌پذیری](../design/ACCESSIBILITY.md)، [تصمیم‌های طراحی](../design/DESIGN_DECISIONS.md) و [prototype](../design/prototype/index.html).

**گام بعدی:** مالک باید تصمیم‌های باز D-04…D-08، D-10/D-11، D-15…D-20، D-23/D-29 را بررسی کند؛ به‌ویژه providerها، fee، shipment/returns/warranty policy و PostgreSQL واقعی. Mission 8 migration با موفقیت روی database تازهٔ local PGlite اجرا شد و API startup شد؛ این اثبات اجرای PostgreSQL واقعی نیست. دفعهٔ بعد browser binary و PostgreSQL محلی لازم‌اند. جزئیات حساب/reservation در [Mission 7](customer-orders.md) و پرداخت/ارسال/پس از فروش در [Mission 8](payments-shipping-after-sales.md) است. Push, merge و deploy انجام نشده‌اند.
