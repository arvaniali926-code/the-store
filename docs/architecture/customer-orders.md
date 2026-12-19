# Mission 7 — Customer accounts, carts, addresses and trial orders

## Implemented boundary

`CustomerModule` exposes `/api/v1/customer` independently from administrator auth. Customer identities cannot be used as administrators. Passwords are bcryptjs cost 12; sessions store only SHA-256 hashes of random 256-bit opaque tokens. Session cookie is HttpOnly, SameSite=Strict, Secure in production, scoped to `/api/v1/customer`, and expires after seven days. A separate readable CSRF cookie is paired with `x-csrf-token` for authenticated unsafe operations. All customer write routes require customer session + CSRF; public guest-cart writes use only the opaque guest cart cookie (HttpOnly, SameSite=Strict, narrow path). Authentication and global throttling are active; login/register are additionally limited to five requests per minute. Invalid credentials use a generic Persian response. There is no recovery/OTP/email/SMS provider or endpoint.

The customer API supports registration/login/logout, current profile/update/password change, list/revoke own sessions, CRUD addresses, cart read/add/set quantity/remove, wishlist read/add/remove/import, checkout, and own order history/detail. Every account resource query scopes by authenticated customer ID. Guest cart token is never stored raw in DB; cart records are account-linked or keyed by its SHA-256 digest. Login and registration merge guest lines into account cart by variant ID, combine duplicates capped at ten, and discard unpublished/inactive variants. Compare remains browser-local. On account entry the storefront migrates valid guest favorite slugs to `CustomerWishlist` and clears its local favorite key after success; signed-in product favorites use the server-backed route.

## Checkout safety and financial semantics

Checkout only accepts an owned address, idempotency key, and the Rial total previously shown for confirmation; prices are reloaded from active, published, currently priced variants and any changed total rejects the submission with the updated exact amount for customer review. Exact amounts are `BigInt`/PostgreSQL `BIGINT` in IRR; no float conversion. Cart and order responses expose the same exact money projection (including exact Toman display) as the catalog contract. Product title, product/variant IDs, variant label, key specification values, unit price, quantity, line amount, currency, exact total, and address are order-time snapshots. Customer cannot set order status. This mission does not perform or imply payment.

Only confirmed physical stock (`InventoryBalance`) can be checked out. Supplier-reported stock is never reserved. A serializable transaction executes atomic conditional SQL updates to increment `reserved` only if on-hand less reserved/quarantined/damaged/safety stock covers the quantity; failure rolls back all reservations and order writes. The transaction appends matching immutable `InventoryLedger` reservation events with before/after buckets and an order reference. Pending trial order creates a reservation but no expiry/release worker or customer cancellation workflow exists yet. This is intentionally conservative; do not deploy for commercial ordering until the reservation lifecycle, payment stage, cancellation/release and operations are reviewed.

Order statuses are `PENDING`, `AWAITING_PAYMENT`, `CANCELLED`, and there is no customer-controlled status mutation route. `CustomerOrder` enforces unique `(customerId,idempotencyKey)`; retries using the same key return the existing order. UI persists the confirmation key for retry in sessionStorage (never an auth token).

## Schema

Migration `20261219100000_customer_checkout` creates `Customer`, `CustomerSession`, `CustomerAddress`, `CustomerCart`, `CustomerCartItem`, `CustomerWishlist`, `CustomerOrder`, and `CustomerOrderItem`, plus status enum, uniqueness/indexes/foreign keys and quantity bounds. Order child rows keep product IDs as historical identifiers and nullable variant references; display facts are snapshotted to remain readable if a product changes. Customer/address/identity data is private and never included in the public catalog projection.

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

## UI

Persian RTL pages: `/account/login`, `/account/register`, `/account`, `/account/addresses`, `/account/wishlist`, `/cart`, `/checkout`, `/orders`, `/orders/[id]`; product detail has an add-to-cart control. Cart rows expose quantity controls/removal, show current backend price and conservative stock eligibility. Checkout explicitly says it is a trial order and no payment is performed.

## Verification and remaining gates

- Prisma schema validation passed. The full third migration was actually applied in a fresh local PGlite sandbox; no PostgreSQL server was available.
- API smoke verified registration, profile fetch, address creation, guest/account cart operations, duplicate registration rejection, logout/session denial, admin receipt of synthetic test stock, and successful single-item checkout with exact money serialization and stock reservation. Checkout against absent stock was verified to reject before order creation. These are local smoke paths, not a full automated integration suite.
- Typecheck/build and API/Web tests passed; customer service tests cover password hashing and duplicate-account rejection. Unit/integration coverage is not yet comprehensive for account isolation, expired sessions, CSRF/rate limits, address ownership, cart merge, price drift, idempotency retries, multi-item snapshots or concurrent transactions.
- Browser automation was attempted but the sandbox Chromium executable failed to start because `libnspr4.so` is missing. Therefore no Mission 7 browser, responsive, or axe/accessibility run is claimed.
- No real PostgreSQL concurrency/migration, penetration test, independent accessibility audit, or load test was run. Application throttling currently uses process-local storage; distributed deployments need a shared rate-limit store. Account enumeration merits security review.
- No external email/SMS/OTP, password recovery, payment, shipping, taxes/fees, order cancellation, reservation expiry/release, fulfillment or production service exists. Pending reservations need an approved lifecycle before commercial use.
- Catalog/account data are synthetic demo content. Owner approval for commercial policy, privacy/retention, address rules, legal basis, currency display, product truth and fulfillment is outstanding.
