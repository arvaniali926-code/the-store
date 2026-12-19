# Mission 11 — Pre-launch engineering/security/operations audit

**Audit date:** 2026-12-18 (UTC)
**Baseline:** `685c604a71172daa63d97b7ff0592ecc11aea5b0` on `arena/b4d41cae-the-store`.
**Scope boundary:** source, tests, local synthetic PGlite only; no external providers, real customer data, real payments, production migration, deployment, or public release.

## Executive result

**Decision: NOT READY for commercial launch.** The repository is a useful feature-rich local/demo implementation, but has not been proven as a commercial system. Verified areas include TypeScript/build/tests, exact integer-money helpers and checkout pricing, mocked transaction/unit invariants, route access guards, fresh synthetic PGlite migrations, basic local HTTP smoke, and an isolated failed-checkout path that correctly produced no order without physical inventory. No P0 was demonstrated in the scoped checks. Four code-level issues discovered in the audit were remediated in this branch: Mission 10 endpoints requested an invalid page size and failed at runtime (P1); admin login lacked a dedicated throttle (P1); 5xx logs printed raw exception messages; and password update/session revocation were not atomic. The latter two were hardened with regression tests.

The system remains a **synthetic demo**: no reliable stock/customer/order data, PSP, carrier, provider integrations, production PostgreSQL verification, backups, operational monitoring, deployment workflow, legal/commercial terms, or live acceptance sign-off. This report is not a security certification, legal opinion, financial-control approval, or release approval.

## Capability audit matrix

PASS means the cited source/tests and the named limited runtime checks support the stated behavior; it does not mean commercial readiness. PARTIAL/NOT TESTED are deliberately not promoted to PASS for unverified behavior.

| Area | Status | Evidence / limits |
|---|---|---|
| Home page, catalog listing, categories, brands, search, filters, sort | PASS (local smoke) | `apps/web/src/app/page.tsx`, `catalog/page.tsx`, `categories/[slug]/page.tsx`; `catalog.service.spec.ts`. Fresh demo GET catalog/brands/categories/filters returned 200. Seed is explicitly synthetic. |
| Product details, images, specifications, price/availability display | PARTIAL | `products/[slug]/page.tsx`, `catalog.service.ts`, `media.service.ts`; read/published-only behavior exists. Media upload is size/type/decode/dimension bounded and stored as normalized WebP. No browser gallery verification or real media corpus was tested; availability unknown is expected without seeded balances. |
| Compare, wishlist, SEO/sitemap | PARTIAL | `/compare`, `/wishlist`, `sitemap.ts`, `robots.ts`; source and unit tests exist, no browser journey/accessibility/device verification. |
| Mission 10 discovery, support, comparison | PARTIAL | `/assistant`, `intelligence.service.ts`, `intelligence.service.spec.ts`. A fresh live request exposed pageSize=100 exceeding the catalog maximum 60; changed all intelligence scans to 60 and added a regression assertion. Follow-up local API calls returned 201; seeded product stock was UNKNOWN, so correct result was no purchasable recommendation. Matching is rudimentary. Support abstains; comparison only reports catalog fields. |
| Registration/login/logout/session management | PARTIAL | `customer.controller.ts`, `customer.guard.ts`, `customer.service.spec.ts`; synthetic registration and session cookie creation locally returned 201. No recovery/forgot-password flow exists; password change exists and now updates password/revokes sessions atomically. No browser auth journey tested. |
| Profile, addresses, carts, guest-cart merge, wishlist | PARTIAL | Customer routes/services and ownership tests. Synthetic address and cart creation returned 201 in isolated run. Cross-account address/order scopes are unit tested. Guest merge was not exercised end-to-end. |
| Checkout/order snapshot and price changes | PARTIAL | `customer.service.ts`, `customer.service.spec.ts`; server re-reads published/active/price-valid IRR variants, calculates with BigInt, snapshots address/items, compares customer-confirmed total and idempotency key, and reserves physical balance transactionally. Mock/unit tests pass. Synthetic checkout with no stock returned 400 and order count remained 0. Successful end-to-end checkout not tested because seed intentionally has no physical inventory. |
| Payment attempts, retries, idempotency, refunds | PARTIAL / NOT COMMERCIAL | `commerce.service.ts`, `payment-gateway.ts`, `commerce.service.spec.ts`. Success/failure/cancel, amount sourced from server order, idempotency and partial/full simulated-refund invariants are unit tested. `LocalPaymentSimulator` only; no PSP, signed callback, real-money reconciliation, sandbox contract, or production financial operation. |
| Shipment, tracking, shipping fees, after-sales | PARTIAL / NOT COMMERCIAL | Commerce service tests cover state rules and case handling. Shipping methods/fees are local records; they are not added to checkout total. No carrier, return/warranty policy, real tracking, outbound messages or legal eligibility is implemented/approved. |
| Supplier records/offers/cost history/snapshots | PARTIAL | `supplier.service.ts`, supplier controller/service specs and role matrix. No actual supplier connection or live data; no production process or procurement lifecycle. |
| Physical stock/reservation/ledger/freshness/alerts | PARTIAL | `inventory.service.ts`, `availability.service.ts`, customer order lifecycle and tests. Checkout uses a conditional SQL reservation and serializable transaction; release is row-locked/idempotent. Unit tests verify conditions, but no real PostgreSQL concurrency race was executed. PGlite demo seed has no stock rows, so all synthetic catalog availability remains UNKNOWN. |
| Admin catalog, orders/customers, suppliers/inventory, commerce, dashboard, audit | PARTIAL | Admin controllers enforce server-side sessions/CSRF/RBAC; per-controller role tests exist. HTTP unauthenticated requests to dashboard/catalog-quality returned 401. No authenticated full management journeys or complete role-by-route live matrix were run. Admin identity is local demo only. |
| Admin catalog-quality intelligence | PARTIAL | Read-only endpoint/page protected by admin session, CSRF, and role guard. Page scan size corrected to catalog max. Route denial tested live; authenticated rendering not tested. |
| RBAC, customer data ownership, IDOR resistance | PARTIAL | Guards and tests in `admin-role-matrix.spec.ts`, customer service, commerce controller specs. Ownership-scoped order/address/payment queries exist. Tests are mainly unit/metadata/mocked service tests; no independent penetration test or full route-role matrix. |
| Password/session security | PARTIAL | bcrypt cost 12; random 32-byte opaque tokens stored hashed; cookies HttpOnly, SameSite Strict, Secure iff production; expiry/revocation checks; customer CSRF compare uses timing-safe hash equality. No MFA, admin recovery, device/session alerting or security review. Login throttles are memory-based. |
| Audit trail | PARTIAL | Mutations call `appendAudit`/transaction audit entries. Inventory ledger has DB triggers against ordinary update/delete/truncate. No external immutable log sink, retention policy, alerting or audit export/restore drill. |
| Database schema, migration from empty | PASS (PGlite only) | Prisma validate/generate passed in this repository before audit. `tools/dev-pglite.mjs` applied six ordered SQL migrations transactionally to a fresh isolated PGlite dataset; all applied and synthetic seed succeeded. This does not establish PostgreSQL compatibility. |
| Migration from prior populated version, rollback, data safety | NOT TESTED | No PostgreSQL server/client/container available; no previous-version snapshot was available. Migration rollback strategy is documented but not implemented/tested. No production DB touched. |
| PostgreSQL concurrency/isolation | NOT TESTED | Tests mock transaction clients and assert serializable/lock calls; PGlite's one-connection demo is not a concurrency proof. No Postgres race/load test. |
| Backup and restore | NOT TESTED | No backup automation or restore procedure was executed. Documentation explicitly says these are release gates. |
| Resilience: DB/service outages, retries, graceful shutdown | PARTIAL | Prisma pool timeouts and shutdown hooks, reservation-expiry retry loop, health endpoint are implemented. Health is process liveness only, not readiness. No fault injection beyond code/unit tests, no restore/failover test. |
| Responsive UI, keyboard, axe/contrast | NOT TESTED in this mission | Browser executable absent; no viewport/keyboard/focus/axe run. Prior prototype/UI reports in docs are not evidence for all current pages. |
| Performance/capacity | PARTIAL (local smoke only) | 10 sequential requests per route in the development/PGlite sandbox: API product list p50 19.7 ms, p95 61 ms; API detail p50 14 ms, p95 23.8 ms; web catalog p50 168.3 ms, p95 421.3 ms; web assistant p50 42 ms, p95 89.9 ms. Built `.next/static/chunks` occupied 908 KiB. Not production-mode load, no concurrency, network, or user device benchmark; not an SLO. |
| Dependency security | PASS for npm audit snapshot only | `npm audit --omit=dev --json`: 0 vulnerabilities in 685 reported dependency nodes (295 prod, 344 dev, 121 optional, 7 peer). Does not include OS/container/base-image risks and is time-bound. |

## Security findings and remediations

| Finding | Severity | Disposition |
|---|---|---|
| Mission 10 discovery/comparison/admin-quality called catalog page size 100, while validated public max is 60; actual live discovery/comparison failed 400. | P1 feature breakage | Fixed all intelligence calls to page size 60; regression asserts the request. Follow-up discovery/compare returned 201. |
| Admin login had only global throttle (120/min default), unlike customer login/registration (5/min). | P1 auth abuse exposure | Added endpoint throttle 5/min and metadata test. The throttle store is process-local; multiple replicas require shared distributed limiting/edge protection. |
| 5xx filter logged raw exception messages, which can contain database/provider details. | P2 information leakage risk | Logs now contain correlation ID, path, method, status and error type, not exception message. Added regression test for message redaction. |
| Password change and session revocation were separate database writes. | P2 consistency/security hygiene | Changed to one DB transaction; no separate failure window. Regression coverage still relies on full test/typecheck, not DB failure injection. |
| `DATABASE_URL` has a clearly local fallback. Production config is not a deployment contract. | P1 release gate | Not changed: production hosting/config choices are unapproved. Must require validated environment and secret-injection before any real deployment. |
| No MFA, password reset/recovery, centralized/distributed rate limiting, PostgreSQL concurrency proof, security scan/pentest, backup/restore. | P1 release blockers / owner-operational gates | Not safely implementable without owner/provider/hosting/legal decisions or real PostgreSQL/CI environment; recorded as open launch gates. |

### Security controls observed (not equivalent to penetration test)

Global DTO whitelist/rejection, JSON body limit 1 MiB and URL-encoded limit 32 KiB, rate limiter (global 120/min; customer/auth endpoints 5/min), same-site cookie and CSRF guards, role guards, parameterized Prisma/raw SQL tagged templates, restricted media upload formats and decoded dimensions, safe media path resolution, security response headers and non-verbose 5xx logs. No CORS policy is enabled; browser API usage is same-origin. HSTS/TLS must be set at a future trusted HTTPS edge; none was exercised here. No outbound URL fetch in the reviewed application path was identified. No SAST/DAST/pentest was run.

## Financial, order and inventory review

- Money uses `BigInt` integer IRR; Toman parsing multiplies by 10 with range and integer validation. Display rejects amounts not exactly representable as whole Toman. `money.spec.ts` tests Persian/Arabic digits, malformed/decimal/grouped values, maximum boundary, conversion, and exact display.
- Checkout loads current active, published and price-valid IRR variants from the database, computes line/total values with `BigInt`, compares expected total, snapshots product/specification/address, reserves each item with a conditional SQL `UPDATE` in a serializable transaction, adds ledger entries and clears cart only after order creation. The current app has no shipping cost in the checkout amount; docs/UI distinguish this demo limitation.
- Mocked service tests cover changed price, insufficient stock, multiple lines, idempotent checkout, simulated payment outcome and partial/full refund boundary. They do not run transaction isolation semantics against actual PostgreSQL.
- Refund amount is bounded against remaining successful payment value and payment row is locked; current endpoint is a **local simulated record**, not a financial refund. PSP amount/currency/callback signature/replay/reconciliation remain absent.
- Reservation expiry runs on service startup and every 15 seconds, with bounded batches and retry logs. This is not durable queue/worker orchestration; restart and duplicate behavior is unit tested, not a production multi-instance stress test.
- Isolated HTTP trial: synthetic account/address/cart were created; checkout for a catalog item with no physical inventory returned 400; subsequent order list had zero orders. The complete test database/media lived under unique `/tmp` paths and was removed after stopping the demo. No actual customers or external side effects were involved.

## Database, migration, recovery

- Fresh isolated PGlite successfully executed all six current migration SQL files, then the synthetic seed. Prisma schema validation/generation are available and ran during recent mission validation. No Prisma migration deploy/reset command was run against any existing DB.
- `psql`, `postgres` and Docker/Compose runtime were unavailable in this environment. Real PostgreSQL behavior, full migration compatibility, lock contention and query plans remain **unverified**.
- No backup/restore operation or rollback drill was performed. Before commercial use, implement encrypted offsite backups under an approved retention/access policy; prove restore to an isolated PostgreSQL instance and validate application startup, media consistency and reservation state. A migration rollback is not presumed safe; use reviewed forward-fix/expand-contract plans.

## Browser and performance

Playwright Chromium launch attempted once and failed because executable was absent: `/home/user/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell`. No installation retry was attempted. A raw HTTP GET of `/assistant` returned 200 and Persian title markup, which does not count as browser QA or accessibility validation. Required viewport matrix (320×568, 390×844, 768×1024, 1024×768, 1440×900), focus/keyboard, axe/contrast and full navigation remain untested.

The performance figures in the capability table are ten sequential local requests each, with warm development servers and one-connection PGlite; they are measured, not estimates. No concurrent load was generated. Do not use them for capacity or launch SLO claims.

## Owner decisions / release gates (no decision was assumed)

1. Legal entity, tax/invoicing, privacy/data retention, warranty, returns/cancellations and customer-support policy (existing D-17…D-20).
2. Approved payment provider, settlement/refund contract and carrier/shipping zones/fees/insurance; authorize sandbox tests only after selection (D-10…D-16).
3. Real product source-of-truth, supplier agreements, catalog evidence/quality, and stock handling rules; populate trustworthy physical inventory and decide supplier-orderability.
4. Hosting/data residency/budget, HTTPS domain/edge, secret manager, MFA/admin identity and least-privilege account assignment (D-02, D-23…D-25).
5. RPO/RTO, backup retention, incident/on-call, SLO, traffic/capacity and monitoring thresholds (D-25, D-29, D-30).
6. AI: whether/when to approve an external provider, consent/privacy rules and cost ceiling. Current capability is deterministic local matching only.

## Mission 12 recommended sequence

1. Owner/legal/finance decisions above; keep demo mode isolated and do not collect real customer records.
2. Deploy an isolated staging-like PostgreSQL, run migration-from-empty and previous-version tests; execute concurrent last-stock checkout, duplicate payment/refund, expiry/restart and recovery tests with synthetic data.
3. Implement production-readiness gates: required env validation, secret manager, TLS/HSTS at edge, MFA/admin bootstrap, shared rate limit, structured redacted logs/metrics/alerts, backup/restore drill, release and forward-recovery runbooks.
4. Choose/contract PSP/carrier only after approval; implement signed callback verification, idempotency/replay tests, reconciliation, shipping charge/quote behavior and approved return/warranty workflows.
5. Load verified catalog/stock evidence and review all products for price freshness/specification/availability. Do not mark unknown inventory orderable.
6. Run browser matrix, keyboard/screen reader/axe/contrast, independent application security review, dependency/secret/SAST/DAST scan, low-risk load profile and complete staged end-to-end tests. Obtain written go/no-go before any public release.

## Final validation result for this audit

The final run passed: **26 test files / 112 tests** (API 22 files / 99 tests; web 4 files / 13 tests), zero failing and zero skipped; both API and web typechecks; ESLint; production API/web build; Prisma schema validation and client generation; `git diff --check`; and full `npm audit` (0 advisories reported in the available registry snapshot). These automated checks do not alter the explicit NOT TESTED items above.

## Evidence commands

From repository root: `npm audit --omit=dev --json`, `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run db:validate --workspace @the-store/api`, `npm run db:generate`, and `git diff --check`. Fresh PGlite migration/seed and HTTP checks used `tools/dev-pglite.mjs` with isolated `/tmp` data. The final commit and resulting command outputs must be recorded in the Mission 11 delivery response; no production migration/deployment is authorized.
