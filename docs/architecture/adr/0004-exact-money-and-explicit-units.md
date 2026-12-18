# ADR-0004: مبلغ دقیق و واحدهای صریح

- **Status:** Proposed; no-float rule is a confirmed product constraint; ledger/display/rounding policy needs owner/accountant approval (D-08).
- **تاریخ:** 2026-12-18
- **مرتبط:** [پول و قیمت](../money-and-pricing.md)، D-07/D-08/D-09/D-10/D-11/D-17.

## زمینه

UI قیمت مشتری را در تومان نشان می‌دهد؛ پذیرش باید mismatch ده‌برابری، FX rounding و order mutation را مانع شود. Float/double برای مالی دقیق نیست. قانون/حسابداری و provider unit را مالک/حسابدار تأیید می‌کند.

## گزینه‌ها

- عدد صحیح با currency+unit+scale explicit و FX exact decimal/rational.
- binary floating-point (رد: خطای دقت/مقایسه/جمع).
- decimal متن خام بدون currency/unit contract (رد: ambiguous).
- ledger داخلی تومان، یا IRR/ریال و explicit display conversion (owner decision).

## پیشنهاد

No binary float. Candidate model `amount_units` integer exact + currency code, unit code and versioned scale; FX snapshot exact decimal or rational with source/time/rounding policy. پیشنهاد market IR ایران: IRR whole-rial ledger and explicit Toman display factor `1 TOMAN = 10 IRR`; this does not decide local accounting. Non-divisible representation cannot be silently rounded.

## پیامدها

- **مثبت:** deterministic totals, explicit contracts, auditability and stable historical snapshots.
- **منفی:** currency metadata/scale/rounding design; integrations need adapters; BigInt limits/JSON serialization considered.
- **Required tests:** conversion round-trip, non-divisible edge, overflow, currency mismatch, FX snapshot immutability, total reconciliation.

## Approval

Owner/accountant D-08 and provider unit D-10/11; tax/legal D-17. No ledger, price engine, order, provider or monetary code is implemented by this ADR.
