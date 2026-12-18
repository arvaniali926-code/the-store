# ADR-0006: REST نسخه‌دار با قرارداد و idempotency

- **Status:** Proposed; endpoint/auth/provider contracts need technical and owner review.
- **تاریخ:** 2026-12-18
- **مرتبط:** [API contracts](../api-contracts.md)، [Security](../security-threat-model.md).

## زمینه

Storefront, admin, future mobile/partner surfaces require clear boundaries; state transitions need validation, authorization and deduplication. Product document recommends versioned REST/OpenAPI but no API exists.

## گزینه‌ها

- REST resource/command endpoints + OpenAPI; consistent with domain modules.
- GraphQL: flexible field selection but additional schema/auth/caching complexity and not required by current clients.
- Unversioned ad hoc endpoints: low initial overhead but breakage/contract drift.

## پیشنهاد

Versioned REST (`/api/v1`) + OpenAPI, explicit error codes, schema validation, allowlisted filters, pagination and correlation IDs. Money/availability use explicit contracts. Every side-effecting order/payment/refund/stock callback has idempotency scope and transaction rules. Provider callbacks are verified server-side; browser redirect is not proof. Domain auth and record ownership enforced server-side.

## پیامدها و گیت

- **مثبت:** predictable clients, generated/contract tests possible, REST resource semantics familiar.
- **منفی:** API version/deprecation governance needed; OpenAPI may lag code; idempotency storage/retention must be designed.
- **گیت:** agree on web routing, auth, guest policy, privacy, payment/provider contracts; generate real OpenAPI only after Mission 4 approval. No route, schema or server implemented.
