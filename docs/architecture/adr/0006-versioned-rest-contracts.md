# ADR-0006: REST نسخه‌دار با قرارداد و idempotency

- **Status:** Proposed for Production; M4/5 local `/api/v1` REST, session auth, validation and OpenAPI route docs are implemented; future order/provider contracts and owner review remain open.
- **تاریخ:** 2026-12-18
- **مرتبط:** [API contracts](../api-contracts.md)، [Security](../security-threat-model.md).

## زمینه

Storefront, admin, future mobile/partner surfaces require clear boundaries; state transitions need validation, authorization and deduplication. Product document recommends versioned REST/OpenAPI; M4/5 now expose catalog and guarded admin supplier/inventory routes, but there is no cart/order/payment API.

## گزینه‌ها

- REST resource/command endpoints + OpenAPI; consistent with domain modules.
- GraphQL: flexible field selection but additional schema/auth/caching complexity and not required by current clients.
- Unversioned ad hoc endpoints: low initial overhead but breakage/contract drift.

## پیشنهاد

Versioned REST (`/api/v1`) + OpenAPI, explicit error codes, schema validation, allowlisted filters, pagination and correlation IDs. Money/availability use explicit contracts. Every side-effecting order/payment/refund/stock callback has idempotency scope and transaction rules. Provider callbacks are verified server-side; browser redirect is not proof. Domain auth and record ownership enforced server-side.

## پیامدها و گیت

- **مثبت:** predictable clients, generated/contract tests possible, REST resource semantics familiar.
- **منفی:** API version/deprecation governance needed; OpenAPI may lag code; idempotency storage/retention must be designed.
- **گیت:** agree on future customer/order auth, privacy retention and payment/provider contracts; add generated contract tests before external clients depend on the API. Nest Swagger documents current local routes but does not prove compatibility or provide generated SDKs. No order, payment or provider route is implemented.
