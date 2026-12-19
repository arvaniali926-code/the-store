# Mission 8 — Payments, shipping and after-sales (local trial only)

## Status and explicit non-goals

This is a local application foundation, not a production payment, carrier, warranty, refund, shipping or customer-service operation. `LocalPaymentSimulator` is the only registered payment adapter. It performs no network calls and transfers no funds; user-selected outcomes are test scenarios handled server-side. The simulation endpoint is disabled when `NODE_ENV=production`. No bank/PSP, shipping provider, notification service, real card details or secrets are connected. Shipping carriers are editable labels only. No SMS/email/webhooks are sent.

Return, exchange, warranty, eligibility periods, who pays shipping, delivery promises, legal disclosures, settlement/reconciliation, and refund policy remain configurable/open. The local shipping fee is recorded in method and shipment snapshots but is **not added to checkout or collected**. Review D-10/D-11/D-15/D-16/D-18/D-19/D-23 in `docs/product/OPEN_DECISIONS.md` before any real operation.

## Model and lifecycle

- `Payment` represents a single attempt for one `CustomerOrder`, with customer ownership, provider label, exact integer minor amount, currency, idempotency key, safe provider reference/error code, refund accumulator and timestamps. A customer may make further attempts with new keys; unique `(customerId,idempotencyKey)` prevents duplicates. Each `PaymentEvent` records the full state transition and safe error code only. No card/PAN/CVV fields exist.
- Status transitions are guarded: `PENDING → PROCESSING → SUCCEEDED | FAILED | CANCELLED`; successful payments can move through `PARTIALLY_REFUNDED` to `REFUNDED`. A full/partial refund is idempotent by payment event key, amount-bounded, transactional, and audited. The payment amount comes from the persisted order, not the request body. On simulator success, payment and order confirmation event/state are committed together; released/expired orders cannot be confirmed. Customer browser input requests a simulator scenario only and cannot submit a bank response or amount.
- `PaymentGateway` is a future adapter contract; the local simulator is the sole implementation, deterministic and synthetic.
- `ShippingMethod` stores local label and integer fee. Every `Shipment` is a package, permitting multiple packages per order, with immutable address recipient snapshot, carrier label, fee/currency snapshot, optional tracking code, idempotency key, status and `ShipmentEvent` history. Status changes are transition-checked, require a tracking code when marked shipped, and create audit entries. Customer tracking reads are scoped to the owned order. No carrier connector exists.
- `AfterSalesCase` supports `SUPPORT`, `RETURN`, `EXCHANGE` and `WARRANTY_REVIEW`, with reason, customer description, optional local `/uploads/` references, idempotency, status and `AfterSalesActivity`. Customer ownership is enforced on creation/list. Internal manager notes are hidden from customer results. Manager changes and shipment/payment mutations use admin session, CSRF and `STORE_ADMIN` RBAC and produce `AuditEvent` entries.
- Order lifecycle remains separate: checkout reserves stock; simulated success transitions the order to `CONFIRMED`; failure/cancel leaves the pending reservation/order available for a new attempt; reservation cancellation/expiry stays the Mission 7.1 flow. Shipment and payment status do not share one status column. Refund does not automatically restock/cancel a paid order; this needs explicit policy and fulfillment/returns modeling before real operations.

## API

Customer routes (customer session + CSRF on writes):

- `GET /api/v1/customer/orders/:orderId/payments`
- `POST /api/v1/customer/orders/:orderId/payments/simulate` body: `idempotencyKey`, `outcome` (`SUCCESS|FAILURE|CANCEL`); local demo only.
- `GET /api/v1/customer/orders/:orderId/shipments`
- `GET|POST /api/v1/customer/after-sales`

Admin routes (admin session + CSRF + `STORE_ADMIN`):

- `GET /api/v1/admin/commerce/payments`; `POST /payments/:id/refunds`
- `GET|POST|PATCH /shipping-methods[/:id]`
- `GET|POST /shipments`; `PATCH /shipments/:id`
- `GET /after-sales`; `PATCH /after-sales/:id`

The admin UI is `/admin/commerce`; customer order detail includes payment attempts, simulator controls, shipment status/tracking and after-sales requests. API access remains the authority regardless of UI visibility.

## Migration and validation

`20261221120000_payments_shipping_after_sales` adds enums and commerce tables, foreign keys, idempotency constraints, money checks, and a new `CONFIRMED` order state. It was applied in a **fresh, isolated local PGlite** database as part of the dev demo smoke and the API started successfully. This does not prove real PostgreSQL locking/enum behavior; no actual PostgreSQL server was available. No production migration was run.

## Limitations and next gates

Unit/service tests validate simulator outcomes, exact order amount, idempotent keys, refund bounds, shipment transition/ownership, after-sales ownership/state transition and audit records; they do not prove transactional races on PostgreSQL. No browser walkthrough or axe results are claimed unless separately run with a working browser binary. Prior to any production connection, add provider signatures/replay defense/reconciliation and real PostgreSQL concurrency tests; confirm prices/fees/refund/tax law and warranty/return policy with the owner and qualified advisors; secure uploads with upload authorization/scanning/retention; add appropriate audit retention, monitoring and operational controls.
