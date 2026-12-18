# ADR-0001: Modular monolith برای نسخهٔ آغازین

- **Status:** Proposed — نیازمند review تیم فنی؛ مالکیت/بودجه هنوز معلوم نیست.
- **تاریخ:** 2026-12-18
- **تصمیم‌گیرندگان:** تعیین نشده.
- **مرتبط:** [نمای معماری](../architecture-overview.md)، [مرز ماژول‌ها](../domain-boundaries.md)، D-02/D-24.

## زمینه

دامنه فروش تک‌مالک با تراکنش‌های مرتبط کاتالوگ/قیمت/موجودی/سفارش است. تیم و volume نامعلوم‌اند؛ microservice از ابتدا هزینهٔ network, deployment, observability و distributed consistency می‌سازد. در عین حال domain boundary و امکان رشد لازم است.

## گزینه‌ها

1. Modular monolith: یک codebase/domain model، module ownership روشن؛ artifact web/API/worker می‌تواند جدا deploy شود.
2. Microservices از ابتدا: استقلال deploy/scale، اما event/data/operations پیچیده و premature.
3. برنامهٔ یک‌تکه بدون boundary: کمترین scaffolding، اما coupling/تغییر پرریسک و ownership نامعلوم.

## پیشنهاد

گزینهٔ 1. هر ماژول contract/app API و data ownership دارد؛ no cross-module direct writes؛ event/outbox برای async؛ shared DB در شروع و process count براساس ops. هیچ module‌ای خودبه‌خود سرویس جدا نمی‌شود.

## پیامدها

- **مثبت:** transactionهای مهم ساده‌تر؛ local dev/release کوچک‌تر؛ boundaryها تست‌پذیر؛ تیم کوچک قابل اداره.
- **منفی:** discipline برای dependency rules لازم؛ deploy مشترک ممکن است release/capacity را محدود کند؛ shared DB جداول را از coupling مصون نمی‌کند.
- **Mitigation:** architecture test/import boundaries, ownership table, application contracts و measured extraction criteria.

## چه چیزی status را تغییر می‌دهد

مالک/تیم D-02/D-24 را بررسی و boundary/ownership را تأیید کند. Separate service فقط با metricهای capacity/availability/team/release، operational budget و consistency plan تصویب شود. هیچ microservice در Mission 3 ساخته نشده.
