# ADR-0003: PostgreSQL به‌عنوان مرجع تراکنشی؛ زیرساخت اضافه defer

- **Status:** Proposed; provider, hosting/region و persistence library بازند.
- **تاریخ:** 2026-12-18
- **مرتبط:** [مدل داده](../data-model.md)، [scalability](../scalability-and-performance.md)، D-25/D-26.

## زمینه

سفارش/stock/price رابطه، uniqueness و transaction/locking می‌خواهند. Product doc PostgreSQL را پیشنهاد می‌کند. Redis, external search, managed queue/object store هزینه/operations و data location decisions دارند؛ volume نامعلوم.

## گزینه‌ها

- PostgreSQL primary و FTS/indexهای اولیه در همان DB؛ cache/queue بعداً.
- SQL بدیل بر اساس team/host support.
- NoSQL primary، یا Redis/Search/queue جدا از شروع.

## پیشنهاد

PostgreSQL relational DB گزینهٔ target transactional source of truth است. PostgreSQL FTS و table/indexهای ساختاریافته برای شروع، پس از benchmark فارسی. Redis و search engine مستقل **deferred** تا trigger اندازه‌گیری‌شده؛ provider object storage بعد از review geography/retention/cost. M4/5 برای اجرای محلی Prisma 7 و PGlite را دارند؛ این انتخاب Production DB/ORM نیست. Worker/outbox پیاده نشده است.

## پیامدها

- **مثبت:** constraints/transactions, familiar relational model, lower initial moving parts, FTS available.
- **منفی:** primary capacity/backup/HA burden remains; FTS quality for Persian must be tested; managed hosting/provider still open; shared DB imposes migration discipline.
- **Mitigation:** performance/volume benchmark, restore test, connection-pool limits, indexing/query plan, and documented extraction thresholds.

## Approval/review

Owner/engineering review D-02/D-25 and operational support/cost/geography. Check PostgreSQL major version lifecycle and toolchain before production. PGlite migration smoke passed locally; it does not validate PostgreSQL compatibility. No Redis, search engine, managed DB, S3 provider, broker, PostgreSQL production connection or deploy has been configured. Prisma is used by the local demo only; its production approval remains open.
