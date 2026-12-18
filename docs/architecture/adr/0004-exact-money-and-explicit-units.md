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

## پیشنهاد و local implementation

No binary float. M4 catalog price is an integer `priceRial` and the Persian UI converts explicitly to تومان; supplier purchase cost in M5 is Prisma `Decimal(24,8)` and travels as a decimal string with ISO-like 3-letter currency. These are local implementations, not accounting or FX approval. Any future ledger uses exact integer/decimal amounts + explicit currency/unit/scale; FX snapshot needs source/time/rounding policy. Non-divisible representation cannot be silently rounded.

## پیامدها

- **مثبت:** deterministic totals, explicit contracts, auditability and stable historical snapshots.
- **منفی:** currency metadata/scale/rounding design; integrations need adapters; BigInt limits/JSON serialization considered.
- **Required tests:** conversion round-trip, non-divisible edge, overflow, currency mismatch, FX snapshot immutability, total reconciliation.

## Approval

Owner/accountant must approve D-08 and provider units D-10/11; tax/legal D-17 remain open. Local catalog pricing and supplier-cost exactness are covered by unit tests, but there is no order/payment ledger, FX, tax, fee or accounting reconciliation implementation. The code does not change this approval gate.
