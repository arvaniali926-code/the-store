# ADR-0002: Candidate stack برای web و API

- **Status:** Proposed; انتخاب نهایی به D-24 (مهارت تیم) و D-25 (hosting/runtime) وابسته است.
- **تاریخ:** 2026-12-18
- **مرتبط:** [ارزیابی فناوری](../technology-assessment.md)، [NFR](../../product/NON_FUNCTIONAL_REQUIREMENTS.md).

## زمینه

صفحات عمومی نیاز به SSR/SEO و RTL دارند؛ پنل داخلی و API دامنهٔ یکسان مصرف می‌کنند. تیم/تجربه/پشتیبانی Node نامعلوم است و product doc چند جایگزین را معتبر می‌داند. تعداد frameworkها و هزینهٔ deployment باید توجیه شود.

## گزینه‌ها

- **A:** Next.js/React/TypeScript web + NestJS/TypeScript API/worker؛ هم‌زبانی، اما دو framework/runtime integration.
- **B:** Vue/Nuxt + API framework متناظر؛ SSR و RTL ممکن، مناسب‌تر برای تیم Vue.
- **C:** Django/Python یا Laravel/PHP یا ASP.NET/.NET؛ domain/API/database در ecosystem آشنا برای تیم موجود؛ زبان متفاوت از UI الزاماً بد نیست.
- **D:** SPA خالص؛ server simplification، اما public SEO/initial render/search-engine constraints نیازمند بررسی بیشتر.

## پیشنهاد

A برای local prototype/M4/5 استفاده شده است، نه به‌عنوان انتخاب مصوب Production. در repository، Next.js/React/TypeScript برای Web و NestJS/TypeScript REST برای API اجرا می‌شوند؛ package manager/npm workspace، versionهای فعلی و Prisma 7 نیز برای همین demo نصب شده‌اند. SSR public routes، same-origin API و domain logic سمت backend اعمال شده‌اند. UI از Mission 2 design cues استفاده می‌کند، نه از کد prototype به‌عنوان runtime dependency.

## پیامدها

- **مثبت:** Typescript بین web/API، SSR candidate، Node ecosystem؛ test pattern و contracts مشترک بالقوه.
- **منفی:** Next+Nest build/deploy complexity, SSR API proxy, dependency surface, runtime cost. تیم متخصص Python/PHP/.NET ممکن است stack بدیل را بهتر نگه‌داری کند.
- **شرط:** RTL/SEO spike, transaction/locking/migration proof, skill review, support lifetime/cost, hosting/network review. استفاده از Node sandbox این تصمیم را اثبات نمی‌کند.

## پیاده‌سازی/status

Web/API و Prisma 7 schema/migration/client برای demo local در repository هستند؛ PGlite برای توسعه استفاده می‌شود. `npm run typecheck`, unit tests و build برای M4/5 اجرا شده‌اند. این شواهد stack production را تأیید نمی‌کنند؛ hosting/runtime support، D-24 skill review، هزینهٔ دو framework و پشتیبانی release همچنان open است. تا review/approval مالک، stack محلی را مصوبهٔ production تلقی نکنید.
