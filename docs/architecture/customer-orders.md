# Mission 7 — Customer accounts, carts, addresses and trial orders

## Implemented boundary

`CustomerModule` exposes `/api/v1/customer` independently from administrator auth. Customer identities cannot be used as administrators. Passwords are bcryptjs cost 12; sessions store only SHA-256 hashes of random 256-bit opaque tokens. Session cookie is HttpOnly, SameSite=Strict, Secure in production, scoped to `/api/v1/customer`, and expires after seven days. A separate readable CSRF cookie is paired with `x-csrf-token` for authenticated unsafe operations. All customer write routes require customer session + CSRF; public guest-cart writes use only the opaque guest cart cookie (HttpOnly, SameSite=Strict, narrow path). Authentication and global throttling are active; login/register are additionally limited to five requests per minute. Invalid credentials use a generic Persian response. There is no recovery/OTP/email/SMS provider or endpoint.

The customer API supports registration/login/logout, current profile/update/password change, list/revoke own sessions, CRUD addresses, cart read/add/set quantity/remove, wishlist read/add/remove/import, checkout, own order history/detail, and cancellation of eligible own pending orders. Every account resource query scopes by authenticated customer ID. Guest cart token is never stored raw in DB; cart records are account-linked or keyed by its SHA-256 digest. Login and registration merge guest lines into account cart by variant ID, combine duplicates capped at ten, and discard unpublished/inactive variants. Compare remains browser-local. On account entry the storefront migrates valid guest favorite slugs to `CustomerWishlist` and clears its local favorite key after success; signed-in product favorites use the server-backed route.

## Checkout, reservation and release safety

Checkout accepts only an owned address, idempotency key, and the Rial total shown for confirmation. Prices are reloaded inside a serializable transaction from active, published, currently priced variants; a changed total rejects checkout with the updated exact amount, requiring customer confirmation. Exact values use `BigInt`/PostgreSQL `BIGINT` in IRR, never floating-point conversion. Product/title/variant/specification/price/quantity/line amount/currency/address are order-time snapshots. Customer cannot set an order status. This is a trial order flow and performs no payment.

Only confirmed physical stock (`InventoryBalance`) can be reserved; supplier-reported stock is never used. For every line, conditional SQL increments `reserved` only when on-hand less reserved/quarantined/damaged/safety stock can cover the requested quantity. The whole serializable transaction rolls back on any shortfall. Immutable `InventoryLedger` `ORDER_RESERVE` entries capture before/after buckets and reference that order. Order idempotency is unique per customer/key; retry returns the existing order rather than reserving again.

Each pending order records reservation creation, expiration (20 minutes), and release timestamps. An in-process worker runs on startup and every 15 seconds, selecting expired pending reservations in bounded batches. It locks each order row, rechecks status/deadline/release marker, and within the same serializable transaction releases each line with a guarded `reserved >= quantity` update and matching `ORDER_RELEASE` ledger entry. Then it marks the order `CANCELLED`, stamps release time, and appends a `RESERVATION_EXPIRED` transition event. Failures roll back atomically and are retried on later passes. The lock, status/release guard, guarded balance update and transaction prevent duplicate or cross-order release and negative reserved balances.

A customer can cancel only their own `PENDING` order before release. Cancellation uses the same locked transactional release path, records `CUSTOMER_CANCELLED`, and cannot be repeated into another inventory mutation. Any non-pending/released order is rejected; no customer-controlled payment or processing transition exists. Order status changes are retained in `CustomerOrderEvent`; reservation lifecycle metadata is on `CustomerOrder`.

## Schema and migration

Migration `20261219100000_customer_checkout` creates account/cart/order foundations. Migration `20261220100000_order_reservation_lifecycle` adds reservation timestamps, order transition events, and the ledger release event support. The Prisma schema declares matching models/relations and requires order-line variants for correct inventory release. Existing historical snapshot values remain independent of future catalog changes.

## API summary

| Method | Path | Access |
|--|--|--|
| POST | `/customer/register`, `/customer/login` | public, throttled |
| POST | `/customer/logout` | session + CSRF |
| GET/PATCH | `/customer/me` | session; PATCH also CSRF |
| POST | `/customer/password` | session + CSRF; invalidates all sessions |
| GET/DELETE | `/customer/sessions[/:id]` | own sessions; delete CSRF |
| GET/POST/PATCH/DELETE | `/customer/addresses[/:id]` | own addresses; writes CSRF |
| GET/POST/PATCH/DELETE | `/customer/cart`, `/customer/cart/items[/:variantId]` | guest opaque cart or authenticated own cart; writes CSRF when signed in |
| GET/POST/DELETE | `/customer/wishlist[/:slug]`, `/customer/wishlist/import` | session; writes CSRF |
| POST | `/customer/checkout` | session + CSRF; owner-scoped address and cart |
| GET | `/customer/orders[/:id]` | only own orders |
| POST | `/customer/orders/:id/cancel` | session + CSRF; own pending order only |

## UI

Persian RTL pages: `/account/login`, `/account/register`, `/account`, `/account/addresses`, `/account/wishlist`, `/cart`, `/checkout`, `/orders`, `/orders/[id]`; product detail has an add-to-cart control. Cart rows expose quantity controls/removal, show current backend price and conservative stock eligibility. Checkout explicitly says it is a trial order and no payment is performed. Eligible pending orders offer cancellation in history/detail.

## Verification and remaining gates

- Prisma schema validation and generated client succeed. The lifecycle migration was applied to a fresh local PGlite sandbox only; no production migration was run. PGlite exercises PostgreSQL-compatible SQL but is not a real PostgreSQL server, so real PostgreSQL concurrency/migration behavior remains unverified.
- API service tests cover customer password/duplicate registration, customer/address/order/cart ownership scoping, expired sessions, CSRF rejection, price drift, stock reduction, repeated idempotency key, multi-item exact totals and reservation ledger events, cancellation, expiry and serializable retry. Existing suites cover catalog/admin authorization and CSRF guard behavior. The full suite currently passes (API 63, web 13). These are unit/service tests, not real concurrent PostgreSQL evidence; no test simulates two committed DB transactions competing for last stock.
- Typecheck, ESLint, and production build pass. The demo stack successfully starts after the production build has completed. A prior `Cannot find module '/home/user/the-store/apps/api/dist/main'` occurred when the dev watcher was rebuilding while the production build wrote/cleared the same `apps/api/dist` output. Running the build first and starting the dev stack afterward avoids that output-directory collision; the stack then reports the API started on port 3001.
- `@playwright/test` and `axe-core` are development dependencies. Browser QA still could not run: `npx playwright install chromium` failed because the browser download from `cdn.playwright.dev` ended with `ECONNRESET` (outbound network restriction); no system browser executable was present. Therefore registration/login/logout/account/address/cart/checkout/order/cancel walkthroughs, responsive widths (320/390/768/1024/1440), console/network inspection and axe scans were not executed, and no browser/accessibility success is claimed.
- No real PostgreSQL concurrency test, penetration test, independent accessibility audit, or load test was run. Application throttling uses process-local storage; distributed deployments need a shared rate-limit store. Account enumeration merits security review.
- Mission 8 adds a local payment simulator, shipping records and after-sales requests; no real payment, carrier, email/SMS/OTP, taxes, fees collection, fulfillment integration or production service exists. Shipping fee is not part of checkout total. Commercial use requires owner/legal review of reservation policy, returns/warranty, privacy/retention, address rules, legal basis, product truth and fulfillment. All data in the local demo are synthetic.
