# ADR-0001: Modular monolith برای نسخهٔ آغازین

- **Status:** Proposed for production; M4/5 local app uses modular-monolith boundaries, but team/owner approval, ownership enforcement and deployment topology remain open.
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

M4/5 پیاده‌سازی local با apps/web و apps/api، Nest modules و Prisma data layer دارد؛ runtime deployment و مرز repository در سطح SQL به‌طور فنی ایزوله نیستند. مالک/تیم باید D-02/D-24 و ownership را تأیید کند. Separate service فقط با metricهای capacity/availability/team/release، operational budget و consistency plan تصویب شود؛ microservice ساخته نشده است.
