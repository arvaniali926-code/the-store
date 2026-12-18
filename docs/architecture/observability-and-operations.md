# مشاهده‌پذیری، SLO و عملیات

- **وضعیت:** برنامهٔ زیرساخت و SLO هنوز پیشنهاد است؛ Mission 5 فقط auditهای دامنه و هشدارهای مدیریتی محلی inventory را افزوده است. telemetry مرکزی، outbound alert، backup job و incident rotation وجود ندارند.
- **نسخه / تاریخ:** 2.0 / 2026-12-18
- **منبع:** `docs/product/NON_FUNCTIONAL_REQUIREMENTS.md` و `docs/product/RISK_REGISTER.md`.

## اصول

- مشاهده‌پذیری باید مسیر business را پیوند دهد، بدون اینکه PII، credential، payload کارت یا secret را ثبت کند.
- Structured log، metric، trace و audit هدف‌های متفاوت دارند: operational log برای تشخیص؛ metric برای روند/alert؛ trace برای latency؛ audit برای عمل حساس و actor. Audit را از دسترسی عمومی log جدا کنید.
- ساعت سیستم UTC/NTP در زیرساخت آینده؛ event زمان وقوع و زمان دریافت را جدا کند.
- correlation ID از ingress در API، worker، adapter و order/payment reference غیرقابل‌شناساییِ شخصی عبور کند. raw customer input در label/metric ممنوع.

## سیگنال‌های پیشنهادی

| دسته | سیگنال نمونه | اقدام/هشدار پیشنهادی |
|---|---|---|
| تجربه وب/API | latency p50/p95/p99 بر route، error rate، 4xx/5xx، saturation، Web Vitals | alert روی baseline/SLO مصوب؛ تفکیک internal از provider latency |
| دیتابیس | connection pool، query p95/slow query، lock wait/deadlock، replication/backup status | high saturation یا migration drift؛ data payload در log نگذارید |
| Checkout/order | quote expiry/change، create-order conflict، reservation expiry، unknown state age | توقف امن در price/stock uncertainty؛ صف رسیدگی با owner |
| Inventory/supply | `supplier_snapshot_age`, stale rate، mapping errors، physical discrepancy، reserved vs on-hand | stale/unknown افزایش یا oversell signal، عملیات دستی/فروش متأثر |
| Payment | verify latency, callback duplicate/signature failure, unknown age, amount mismatch, refund/settlement variance | page incident برای mismatch/unverified؛ auto-retry مالی نامحدود ممنوع |
| Worker/queue | backlog/oldest age, retry count, dead letter, outbox lag | back-pressure و manual review؛ retry cap و dedupe |
| Security | auth/OTP rate-limit, admin privilege changes, denied IDOR attempts, secret scanning | alert قابل پاسخ؛ log-safe actor ID و no credential |
| Recovery | backup freshness/result, restore drill date, storage capacity | backup miss/restore failure مانع release طبق policy |

این نام‌ها فقط سنجهٔ پیشنهادی‌اند؛ تعریف denominator، label cardinality، threshold، on-call owner و retention پیش از deployment تصویب شود. استثنا: پنل Mission 5 قواعد محلی `LOW_SELLABLE_STOCK`, `STALE_SUPPLIER_SNAPSHOT`, `OPEN_DISCREPANCY`, `NO_ACTIVE_SUPPLIER` دارد که با آستانهٔ مدیر قابل فعال‌سازی‌اند؛ پیش‌فرض خاموش‌اند، فقط درخواست‌محور محاسبه می‌شوند و هیچ اعلان outbound/telemetry مرکزی نمی‌فرستند.

## SLOهای موقت و وابستگی

NFR اولیه پیشنهاد می‌کند: عمومی LCP p75 ≤2.5s، INP p75 ≤200ms، CLS p75 ≤0.1؛ API p95 ≤500ms؛ search p95 ≤1s؛ دسترس‌پذیری 99.5% ماهانه برای مسیر خرید؛ RPO ≤24h و RTO ≤8h. این اعداد هدف برنامه‌ریزی‌اند، نه تعهد یا SLA. ترافیک/بودجه/hosting نامعلوم است و هدف سفارش/پرداخت شاید recovery سریع‌تر بخواهد. D-02/D-25/D-29، هزینهٔ provider و ترافیک واقعی لازم‌اند. مالک و تیم SLO/maintenance window و error budget را تصویب کنند.

## Audit و حفاظت telemetry

Audit حساس: actor/service identity، action، target ID، UTC time، source/correlation، before/after مختصر، reason و approval reference؛ no secrets, OTP, full address, payment card, auth header. دسترسی read محدود و export audit خودش ثبت شود. Retention/immutability/legal hold باز است. Logs دارای redaction و sampling؛ trace body/payload پیش‌فرض disabled.

## ثبت موجودی و هشدارهای Mission 5

- Audit همان DB برای mutationهای supplier/category/offer/cost/snapshot، inventory ledger/discrepancy، policy و alert-rule استفاده می‌شود؛ دسترسی آن public نیست. ledger دارای before/after و actor/reason/reference است و migration، UPDATE/DELETE/TRUNCATE عادی آن را رد می‌کند. این trigger در برابر مالک/DBA یا DDL tamper-proof نیست؛ برای سایر `AuditEvent`/supplier cost history نیز trigger immutability جداگانه‌ای وجود ندارد. observability مرکزی پیاده نشده است.
- Admin alert view از state فعلی و قواعد پیکربندی‌شده query می‌شود؛ آستانهٔ کمبود/مغایرت/نبود supplier بر مقدار مدیریتی است و grace زمان stale علاوه بر TTL تعریف می‌شود. نبود TTL به معنی نبود تشخیص قابل‌اعتماد stale است؛ supplier data عمومی در هر حال UNKNOWN می‌ماند.
- تا وقتی alert recipient، شدت، escalation، کانال و رضایت/مالک تعیین نشده‌اند، alert فقط در پنل است و هیچ پیام یا سرویس خارجی فراخوانی نمی‌شود.
- راهنمای اپراتور برای workflow دستی در [راهنمای عملیات تأمین/موجودی](../operations/supplier-inventory.md) است. این سند backup، restore، incident SLA یا production command را تعریف نمی‌کند.

## Incident response و runbookهای لازم

پیش از launch runbook تمرین‌شده برای: DB outage/recovery؛ payment unknown/duplicate/mismatch؛ stale supplier/outage؛ stock discrepancy/oversell؛ queue/DLQ؛ credential leak؛ PII disclosure/data request؛ restore/rollback؛ carrier loss/return لازم است. راهنمای Mission 5 یک runbook محلی محدود برای supplier/inventory دارد، نه incident rotation/production procedure. هر runbook نهایی به owner، severity، trigger، safe-disable و evidence نیاز دارد؛ متن حقوقی یا وعدهٔ زمان پاسخ در این Mission تولید نشده.

## Backup و restore

Encrypted backup و replication انتخاب‌شدهٔ host، failure-domain separation، database + object consistency، retention و کلید دسترسی مستقل لازم‌اند. یک backup موفق به معنی restore موفق نیست؛ restore drill در محیط جدا با اندازه‌گیری RPO/RTO و ثبت evidence باید پیش از production و دوره‌ای انجام شود. این repository فعلاً backup config ندارد؛ `compose.yaml` volume محلی را فقط برای توسعه نگه می‌دارد.
