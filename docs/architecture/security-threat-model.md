# مدل تهدید و امنیت

- **وضعیت:** threat model اولیه؛ Mission 4/5 از نشست/RBAC/CSRF موجود و Audit استفاده می‌کند و دسترسی خصوصی supplier/cost را محدود کرده است. تست نفوذ، privacy review، compliance یا certification انجام نشده.
- **نسخه / تاریخ:** 2.0 / 2026-12-18
- **دامنه:** معماری آیندهٔ فروشگاه، پنل داخلی، API، DB، رسانه و اتصال‌های بالقوه. Prototype نمونه سیستم عملیاتی نیست.

## هدف‌های امنیتی و دارایی‌ها

1. محرمانگی و دسترس‌پذیری اطلاعات مشتری (تلفن، نشانی، سفارش) و دسترسی مدیر.
2. یکپارچگی قیمت، ارز/واحد، موجودی فیزیکی، رزرو، سفارش، پرداخت و refund.
3. محرمانگی credential/secret/provider reference، قرارداد تأمین و داده‌های مالی.
4. اصالت callback و audit؛ قابلیت بازسازی رخداد بدون ثبت PII خام.
5. صحت محصول/ضمانت/محتوای عمومی و منع نمایش stock/قیمت stale به‌عنوان قطعی.

## Trust boundary

[نمودار مرز اعتماد و جریان داده](diagrams/security-boundaries.md) مراجع trust را نشان می‌دهد: browser غیرقابل‌اعتماد؛ edge/web؛ API/domain؛ worker; DB/Object store؛ provider callbacks؛ operator/admin. Client input، provider payload، import CSV و event queue همگی ورودی untrusted هستند.

### داده‌بندی پیشنهادی

| کلاس | نمونه | کنترل پایه |
|---|---|---|
| عمومی | محصول منتشرشده، مقالهٔ مصوب | integrity/provenance؛ cache با freshness |
| داخلی | supplier terms، cost، audit metadata، operational alert | RBAC، log محدود، export audit، retention مصوب |
| حساس/شخصی | تلفن، نشانی، سفارش، consent، support case | least privilege، encryption/transport، mask، access audit، retention/deletion policy |
| راز | password hash, OTP secret, session/token, provider credential, private key | فقط secret manager/secure runtime؛ هرگز Git, image, log, URL یا chat |
| مالی پرریسک | payment reference, amount, refund, settlement | segregation, idempotency, reconciliation; card/CVV در سامانه دریافت/ذخیره نشود |

## STRIDE-like ارزیابی اولیه

| تهدید و مسیر | اثر | کنترل طراحی/آزمون آینده | باقی‌مانده/مالک |
|---|---|---|---|
| Spoofing: account takeover یا admin credential compromise | داده مشتری/تغییر قیمت، stock یا refund | rate-limit، session hardening، recovery ضد-enumeration، MFA مدیر، re-auth برای عمل حساس، revoke و alert | vendor auth/کانال OTP و policy باز؛ R-12 |
| Tampering: SKU/price, reservation, callback یا CSV دستکاری | زیان مالی/فروش نادرست | server-side domain validation، immutable price/order snapshots، transaction/constraints، supplier provenance، signature/replay/idempotency | load/concurrency/contract test باید در آینده اجرا شود |
| Repudiation: عملیات مدیر یا webhook بدون ردپا | دشواری تطبیق/رسیدگی | append-only audit با actor/time/source/before-after/reason/correlation؛ دسترسی read محدود و retention مصوب | policy دست‌کاری‌ناپذیری و مالک audit باز |
| Information disclosure: IDOR، export/backup/log، error | PII، secret، supplier/cost افشا | object-level auth، masking، encryption in transit/at rest بر اساس host، least privilege، response redaction، secret scanning | data residency/retention و law review باز |
| Denial of Service: OTP/search/checkout/provider storm | هزینه، دسترس‌ناپذیری/صف | edge/app limits، bounded query/body, timeout, queue back-pressure, circuit breaker, provider budget/alert | threshold/hosting/traffic unknown؛ D-29 |
| Elevation: role bypass، mass assignment، admin route | تغییرات مالی/PII غیرمجاز | server-side RBAC + record ownership, negative tests, separate admin auth policy, audit, MFA | role matrix/dual approval D-23 open |
| SSRF/open redirect/file exploit | compromise backend/storage | URL egress allowlist, redirect validation, MIME+size scan, safe object keys, no execution, CSP and response headers | storage and WAF decisions open |
| Fake/duplicate payment callback | order paid twice/false success/refund | provider signature + nonce/time window, server verify, unique txn, exact amount/currency/order match, idempotency, reconciliation queue | PSP contract and test sandbox absent; R-06/07 |
| Stale supplier data / wrong variant | oversell, cancellation, warranty dispute | separate snapshot/on-hand model, TTL, SKU mapping review, unknown fail-closed, physical receipt/inspection, order snapshots | business sourcing/TTL/acceptance open; R-01/03/05 |
| Malicious dependency/build artifact | supply-chain compromise | lockfile, provenance/review, automated dependency/SAST scan, minimal images, secret scanning, signed artifact policy | toolchain not selected; no pipeline built |

## کنترل‌های پایهٔ معماری

- TLS edge-to-service حسب hosting؛ DB private network، least privilege service role، encryption at rest/backup از قابلیت میزبان پس از بررسی.
- CORS allowlist، CSRF برای session mutation، CSP/secure headers، context-aware output encoding، parameterized DB، upload allowlist و max size.
- محیط dev/test از اطلاعات واقعی جدا؛ فقط synthetic/anonymous data. Staging provider sandbox تنها پس از approval و credential امن.
- secrets جدا از code/config docs؛ rotation، scope per environment، revocation و audit. `.env.example` فقط مقدار آشکارا fake برای loopback DB است.
- data minimization: telemetry, tracing, errors و test fixture نباید شماره تلفن، آدرس، OTP، session یا provider secret ثبت کنند.
- emergency disable برای integration/checkout و runbook برای payment unknown, stale supplier, DB recovery, credential leakage.

## مرزهای پیاده‌شده در Mission 5

- Supplier contact/commercial fields و تاریخچهٔ هزینه فقط از routeهای admin با `SUPPLIER_MANAGER`/`STORE_ADMIN` خوانده می‌شوند. نقش‌های کاتالوگ دسترسی اضافه نمی‌گیرند؛ `INVENTORY_MANAGER` می‌تواند snapshot را ثبت/بازبینی کند ولی cost read/write ندارد.
- همهٔ مسیرهای جدید از `AdminSessionGuard`, `AdminCsrfGuard`, `RolesGuard` مشترک و validation سراسری عبور می‌کنند؛ mutationها با actor به `AuditEvent` متصل‌اند. UI پنهان‌کردن دکمه جای مجوز API را نمی‌گیرد.
- Public product response allowlist شده و فقط availability status ارائه می‌کند؛ supplier name/contact/cost/quantity/supplier SKU در آن نیست. snapshot stale/unknown به definite status تبدیل نمی‌شود.
- Inventory API با قیدهای DB و transaction `SERIALIZABLE`/`FOR UPDATE` مقادیر منفی/oversell را رد می‌کند؛ درخواست concurrency واقعاً روی PostgreSQL هنوز آزموده نشده.
- این کنترل‌ها بررسی امنیت مستقل، MFA، تخصیص نقش production، رمزنگاری/retention نهایی PII، DB trigger علیه تغییر مستقیم DBA یا privacy/legal approval محسوب نمی‌شوند.

## Threat review و launch gate آینده

پیش از هر release production باید threat workshop، abuse-case review، dependency/SAST/secret scan، authorization/IDOR tests، webhook replay/amount mismatch tests، file import validation، DAST و security review متناسب اجرا شود. بخشی از RBAC/CSRF/privacy unit tests در M4/5 وجود دارد؛ scan، pentest و security review مستقل اجرا نشده‌اند. پیش از فروش واقعی، PCI scope/حقوقی بر اساس قرارداد و متخصص واجد صلاحیت تعیین شود؛ هیچ انطباق PCI/WCAG/قانونی در این سند ادعا نمی‌شود. Privacy retention/data-subject حقوق، hosting location و قانونی ایران به D-17…D-20/D-25 و مشاور رسمی نیاز دارند.
