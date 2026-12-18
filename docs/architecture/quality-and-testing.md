# کیفیت، آزمون و release gates

- **وضعیت:** test strategy آینده و unit tests M4/5 در repository هستند؛ CI، PostgreSQL واقعی، security review و release gate production وجود ندارد.
- **نسخه / تاریخ:** 2.0 / 2026-12-18
- **معیار پذیرش مرجع:** `docs/product/ACCEPTANCE_CRITERIA.md`؛ پیشنهادهای NFR را از مصوبهٔ مالک تفکیک کنید.

## لایه‌های آزمون

| لایه | هدف/نمونه | داده و ایزولاسیون |
|---|---|---|
| Static | format, lint, type-check, import/dependency boundaries, secret/dependency scan, migration lint | بدون network/service؛ CI fail on new blocker |
| Unit | money unit conversion/overflow/rounding, price version, domain transitions, stale status, idempotency state | clock/fx/provider injected; deterministic |
| Integration | PostgreSQL constraints/transactions/locks, reserve race, outbox, repository ownership, authz, audit | ephemeral DB, fake data; rollback/cleanup per test |
| Contract | REST/OpenAPI compatibility; PSP/SMS/shipping/supplier adapter request/response/signature | fixtures/sandbox contract only; no real transaction in CI |
| Component/UI | Next components, form validation, RTL, focus/ARIA, design tokens, loading/error/empty | no PII; viewport/browser emulation |
| E2E | search→product; account/order ownership; price/stock recheck; admin permission; mock payment timeout/duplicate | synthetic database; provider stub; no live service |
| Non-functional | load/soak, security/DAST, accessibility, browser matrix, backup/restore, disaster rehearsal | isolated staging-like; budget/target approved first |

## Must-have domain tests

- **Money:** IRR↔TOMAN exact factor, input non-integer/non-divisible policy, large values/overflow, currency mismatch, scale version, FX snapshot immutability, rounding edges; no float path.
- **Catalog:** SKU/variant collision, unknown/missing spec, wrong media mapping, publish/unpublish, owner-specific authorization.
- **Supplier/inventory:** stale TTL, missing source, repeated import, verified vs allocated vs on-hand, partial receipt/quarantine, inbound exclusion, reservation race for last unit, expiry/release exactly once.
- **Order:** immutable product/price/address/policy snapshots, price changed between cart/checkout, duplicate create-order idempotency, no order without allowed status.
- **Payment:** signature/replay, duplicate/out-of-order callback, amount/currency mismatch, timeout/unknown, verify server-side, refund authorization and idempotency.
- **Security:** horizontal/vertical access, IDOR, CSRF/CORS, rate limits, mass assignment, input/output encoding, file validation, secret/PII redaction.
- **Presentation:** Persian/Latin/bidi, RTL, long labels, Arabic/Persian digit policy, mobile 320px/keyboard/zoom, keyboard-only, screen reader names, contrast/reduced motion.

## CI quality gate پیشنهادی

PR: static checks → unit → integration against disposable DB → contract validation → frontend/backend build → SAST/dependency/secret scan → test summary. Release candidate: migration compatibility + synthetic smoke in isolated staging → accessibility/security/load thresholds approved → backup/restore/release checklist. No production deploy without human authorization, go/no-go, rollback and owner approval.

Coverage درصد هدف به‌تنهایی معیار صحت نیست؛ برای money/inventory/order/auth require behavioral invariants. Flaky testها ثبت/اصلاح شوند، نه quarantine نامحدود. Production smoke هیچ پرداخت واقعی انجام نمی‌دهد مگر release/contract owner-approved باشد.

## Mission 2 prototype — شواهد محدود

`docs/design/FINAL_DESIGN_REVIEW.md` مرور 126 نمونهٔ prototype در شش viewport را گزارش می‌کند: 0 axe violations، 72/72 flow و 21/21 keyboard/focus assertion. همان سند محدودیت‌ها را هم ثبت می‌کند: مرورگرهای دیگر، دستگاه فیزیکی/touch، assistive tech، 200/400% zoom و full WCAG certification اجرا نشده‌اند. Prototype در M4/5 دست‌نخورده باقی مانده و آن مدرک به backend/application یا WCAG conformance کلی تعمیم‌پذیر نیست. برای UI جدید M5 در 2026-12-18 مرور هدفمند Chromium انجام شد: supplier empty/detail، inventory list/detail، admin login و flowهای اصلی در viewportهای desktop 1440×1000، tablet 768×1024 و mobile 390×844؛ axe-core روی 14 حالت اجرا شد و violation نداشت. این مرور جای ماتریس کامل browser، دستگاه واقعی/touch، assistive tech، zoom یا گواهی WCAG را نمی‌گیرد.

## شواهد آزمون افزوده‌شده در Mission 5

- backend unit: supplier decimal/history exactness و جلوگیری از نسخهٔ تکراری؛ roles metadata و جداسازی permission؛ availability physical-vs-supplier، TTL/report time، verification/fail-closed؛ ledger before/after، رد موجودی منفی و over-reserve، mapping offer به variant و درخواست قفل/Serializable در رقابت رزرو.
- frontend unit: labels برای READY/ORDERABLE/OUT_OF_STOCK/STALE/UNKNOWN؛ payloadهای receipt/reservation/condition؛ عدم تبدیل snapshot supplier به on-hand؛ cost decimal به رشته، validation مقدار.
- Mission 4 catalog privacy/price/CSRF tests همچنان فعال‌اند.
- این‌ها unit/service tests هستند؛ concurrency test از transaction mock استفاده می‌کند و integration test race واقعی در PostgreSQL نیست. در 2026-12-18 migration `20261218133000_supplier_inventory` و seed با runner PGlite تازه اجرا شدند؛ DML مستقیم UPDATE/DELETE/TRUNCATE روی synthetic ledger با SQLSTATE `55000` رد شد. این smoke اثبات compatibility با PostgreSQL نیست. PostgreSQL واقعی و `prisma migrate deploy` واقعی اجرا نشده‌اند.

## وضعیت فعلی و پذیرش آینده

آخرین validation محلی در 2026-12-18: `db:validate`، typecheck، API tests (**13 files / 46 tests**)، Web tests (**4 files / 13 tests**)، Prisma client generation/API-Web production build و `git diff --check` pass شدند. مرور Chromium هدفمند 21 flow را پوشش داد؛ 14 اجرای axe-core بدون violation داشتند. در مرورگر فقط دو خطای HTTP موردانتظار دیده شد: 400 برای رزرو متجاوز از موجودی (رد شد) و 503 برای fault injection (حالت خطا/پاک‌شدن دادهٔ کهنه تأیید شد)؛ page errors و request failures صفر بودند. Root lint script، CI، SAST/DAST/security scan خودکار وجود ندارد؛ Docker/Compose در محیط موجود نیست. PostgreSQL واقعی، migration deploy واقعی، concurrency race واقعی در PostgreSQL، browser/device matrix کامل، load و security review همچنان gateهای آینده‌اند. معیارها را با AC-P0-01…10 trace و نتایج را همراه commit/محیط ثبت کنید؛ Release هیچ‌گاه از روی وضعیت این سند تنها پذیرفته نیست.
