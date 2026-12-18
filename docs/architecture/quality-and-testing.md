# کیفیت، آزمون و release gates

- **وضعیت:** test strategy آینده؛ برنامهٔ محصول در این Mission ساخته نشده و هیچ تست backend/CI اجرا نشده.
- **نسخه / تاریخ:** 1.0 / 2026-12-18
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

`docs/design/FINAL_DESIGN_REVIEW.md` مرور 126 نمونهٔ prototype در شش viewport را گزارش می‌کند: 0 axe violations، 72/72 flow و 21/21 keyboard/focus assertion. همان سند محدودیت‌ها را هم ثبت می‌کند: مرورگرهای دیگر، دستگاه فیزیکی/touch، assistive tech، 200/400% zoom و full WCAG certification اجرا نشده‌اند. این مدرک فقط برای prototype محلی است؛ نه backend/application، نه WCAG conformance کلی، نه security/performance production.

## وضعیت فعلی و پذیرش آینده

هیچ package manager، app test runner یا CI وجود ندارد؛ بنابراین build/lint/test/security scan خود محصول اجرا نشده. Docker/Compose نیز در محیط موجود نیست. در Mission 4 ابزار بر اساس stack نهایی انتخاب، test fixture صرفاً synthetic ساخته، معیارها به AC-P0-01…10 trace و نتایج با commit/محیط ثبت شوند. Release هیچ‌گاه از روی وضعیت این سند تنها پذیرفته نیست.
