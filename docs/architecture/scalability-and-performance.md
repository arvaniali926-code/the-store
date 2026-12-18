# مقیاس‌پذیری و کارایی

- **وضعیت:** strategy و thresholdهای production موقت‌اند؛ local M4/5 catalog/supplier/inventory schema و runtime دارد، اما SKU واقعی، concurrency، peak traffic، workload و بودجه تعیین نشده‌اند.
- **نسخه / تاریخ:** 2.0 / 2026-12-18
- **اصل:** ظرفیت را اندازه‌گیری کن؛ از microservice/infra هزینه‌بر بدون evidence پرهیز کن.

## رشد مرحله‌ای پیشنهادی

1. **شروع:** web SSR + API modular monolith، PostgreSQL primary، یک worker سبک در همان codebase؛ محدودسازی و DB query optimization؛ cache تنها برای محتوای کم‌تغییر اگر benchmark نیاز نشان دهد.
2. **افزایش خواندن:** CDN/static media؛ cache taxonomy/home/content با key شامل locale/market; catalog search در PostgreSQL FTS; read query/index/materialized view طبق query plan.
3. **کار پس‌زمینه:** transactional outbox و worker با retry/backoff/DLQ/metrics؛ queue فناوری مستقل زمانی که DB-backed delivery یا throughput/latency کافی نباشد.
4. **گسترش اپ:** stateless web/API replica با connection pool؛ rate limits/distributed coordination فقط با نیاز multi-instance؛ DB capacity/locking/backup آزمایش شود.
5. **Extract فقط با شواهد:** دامنهٔ مستقل مثل search/media/job، اگر SLA/scale/team ownership/release boundary و هزینهٔ split روشن باشد؛ داده و API قرارداددار شود.

## جلوگیری از ناهماهنگی

- Price, promotion, stock, order, payment، reservation و permission از cache به‌عنوان source of truth خوانده نمی‌شوند؛ checkout revalidate transactional.
- Cache invalidation/TTL per key و stale behavior تعریف می‌شود؛ اگر قیمت یا stock تازگی ندارد، unknown/fail-safe؛ Redis cache source نیست.
- Search index/cached document read model است؛ SKU و publication state از Catalog، price/stock از domain authoritative contracts.
- DB pool bounded؛ worker concurrency محدود؛ query N+1، wide export، unbounded list و large file upload محدود/پایش.
- request timeout/budget و provider timeout؛ retry با exponential backoff + jitter و idempotency؛ circuit breaker و manual fallback.
- Images variants/responsive formats و lazy loading؛ product hero مهم، layout reservation/CLS؛ طراحی بصری [Responsive Design](../design/RESPONSIVE_DESIGN.md) محفوظ است.

## اهدافی که هنوز هدف قطعی نیستند

NFRهای پیشنهادی: LCP p75 ≤2.5s, INP ≤200ms, CLS ≤0.1; internal API p95 ≤500ms, search p95 ≤1s, checkout internal computation p95 ≤1.5s (provider excluded); 99.5% monthly availability; load test ≥2× owner-estimated peak. هیچ estimate numerically برای peak نداریم، بنابراین 2× را نمی‌توان فعلاً محاسبه/تأیید کرد. Data-field, device/network, hosting region, warm/cold, cache hit rate و observed baseline باید در report باشند.

## Capacity review inputs

پیش از انتخاب size/replicas/storage: SKU و image count/size؛ read/write ratio؛ روزانه/peak sessions/orders؛ search query mix فارسی/لاتین؛ concurrent checkout؛ nightly import/job; data retention; support/report export; vendor latency; data geography; monthly infra budget. D-02/D-03/D-25/D-26/D-29 باز هستند.

## معیار ورود به موتور/سرویس مستقل

Search مستقل وقتی PostgreSQL FTS بعد از relevance/typo/tail/latency test فارسی و catalog scale پاسخ‌گو نباشد و ops/budget معقول باشد. Redis وقتی cache/rate limit/queue multi-instance نیاز واقعی و failure/backup behavior تعریف شود. read replica وقتی primary read pressure اندازه‌گیری‌شده و freshness tolerate شود. service extraction تنها وقتی ownership, independent release/scale, data contract, operational burden و rollback تأیید شود. معیار «بهتر است چون بزرگ‌تر است» کافی نیست.

## ارزیابی فعلی

هیچ load/performance benchmark اجرا نشده است؛ schema/index و runtime local M4/5 وجود دارند، اما cache، worker/outbox و CDN نداریم. build و prototype layout review performance Production را اثبات نمی‌کنند. threshold نهایی و هزینه نیازمند مالک/تیم/میزبان منتخب‌اند.
