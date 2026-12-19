# قراردادهای API نسخه‌دار و پیاده‌سازی Mission 5–8

- **وضعیت:** مسیر عمومی catalog، endpointهای مدیریتی supplier/inventory، مسیرهای مشتری/سبد/سفارش، simulator پرداخت محلی، ارسال و خدمات پس از فروش در `/api/v1` پیاده‌سازی شده‌اند؛ هیچ PSP/carrier واقعی متصل نیست.
- **نسخه / تاریخ:** 2.0 / 2026-12-18
- **قاعده:** API مرورگر منبع حقیقت قیمت/موجودی/مجوز نیست؛ تصمیم حساس در backend مالک دامنه است. پاسخ عمومی availability فقط state کلی دارد و دادهٔ خصوصی تأمین‌کننده/هزینه را افشا نمی‌کند.

## سبک و naming

قرارداد اجراشده REST نسخه‌دار زیر `/api/v1`، JSON UTF-8 و Swagger/OpenAPI پویا در `/api/docs` است. Breaking change همچنان نیازمند نسخه/بازبینی است؛ CI compatibility check یا static OpenAPI snapshot در این Mission اضافه نشده است. endpointهای زیرِ قسمت «Mission 5» واقعی‌اند و به نشست مدیر/CSRF/RBAC وابسته‌اند؛ checkout/provider مسیرهای جدول باقی‌مانده صرفاً آینده‌اند.

## مرزهای resource (نمونهٔ آتی)

| حوزه | Read/write contract احتمالی | مجوز/احتیاط |
|---|---|---|
| Storefront | `GET /catalog/products`, `/catalog/products/{slug}`, `/brands`, `/categories`, `/filters` | منتشرشده‌ها؛ filter/sort allowlist؛ قیمت فروش جدا؛ `availability` فقط state مشتری‌پسند بدون supplier name/cost/quantity |
| Catalog Admin | `/admin/catalog/...` | Mission 4; همان نشست/RBAC/CSRF و audit موجود |
| Supplier Admin | `/admin/suppliers`, `/categories`, `/variants`, `/{id}/offers`, `/{id}/offers/{offerId}/cost`, `.../cost-history`, `.../snapshots` | RBAC: هزینه/تماس فقط `SUPPLIER_MANAGER` یا `STORE_ADMIN`; snapshot entry/review همچنین `INVENTORY_MANAGER`; pagination, validation, audit |
| Inventory Admin | `/admin/inventory`, `/{variantId}`, `/{variantId}/movements`, `/{variantId}/discrepancies`, `/policy`, `/discrepancies`, `/alerts`, `/alert-rules` | `INVENTORY_VIEWER/MANAGER` یا `STORE_ADMIN`; mutation فقط manager/admin؛ transaction، reference و audit |
| Customer cart/checkout/orders | `/customer/cart`, `/customer/checkout`, `/customer/orders` | پیاده‌شده با owner-scoping، exact amount revalidation، idempotency و reservation expiry; trial-only |
| Customer payment/shipping/after-sales | `/customer/orders/{id}/payments`, `/payments/simulate`, `/shipments`, `/after-sales` | simulator محلی، customer ownership/CSRF و وضعیت‌ها ساخته شده؛ real provider/webhook/fulfillment ارتباط ندارند |
| Admin commerce | `/admin/commerce/payments`, `/refunds`, `/shipping-methods`, `/shipments`, `/after-sales` | فقط `STORE_ADMIN` + session + CSRF؛ audit برای تغییرات؛ هیچ refund واقعی/حمل‌کنندهٔ بیرونی نیست |
| Supplier source | `SupplierSourceAdapter` interface | interface آینده فقط؛ implementation، credential، polling، import، callback و outbound اتصال ندارند |

Mission 8 payment amount is read from the persisted order in the backend; browser supplies only a local simulator outcome and idempotency key. Successful simulation and order confirmation are one transaction. Refund operations use integer amount, unique event idempotency and immutable audit, but do not move funds. Shipment charges are metadata snapshots and are not included in checkout. Return/warranty/shipping commercial policy remains open. See [Mission 8 architecture](payments-shipping-after-sales.md).

APIهای M5 همه پشت `AdminSessionGuard`, `AdminCsrfGuard`, `RolesGuard` موجود و validation سراسری‌اند. CATALOG-only roleها permission supplier/inventory نمی‌گیرند. APIهای عمومی هرگز endpoint هزینه/تماس/offer/snapshot ندارند. این پیاده‌سازی مجوز business/order/real integration یا فروش نیست.

## قرارداد Money و availability

قیمت فروش کاتالوگ از مبلغ صحیح Rial نمایش‌داده‌شده به Toman با تبدیل صریح می‌آید؛ هزینهٔ خرید در `SupplierOffer` با رشتهٔ ده‌دهی و `DECIMAL(24,8)` جدا است و هرگز در پاسخ عمومی قرار نمی‌گیرد. پاسخ عمومی برای محصول/variant وضعیت یکی از `READY_TO_SHIP`, `ORDERABLE`, `OUT_OF_STOCK`, `STALE`, `UNKNOWN` را می‌دهد؛ مقدار/نام منبع داخلی را نمی‌دهد. `READY_TO_SHIP` فقط از physical sellable stock است. `ORDERABLE` به TTL و دو مجوز صریح policy/offer و snapshot تازه/تأییدشده نیاز دارد. `OUT_OF_STOCK` فقط وقتی snapshot تازه/تأییدشدهٔ صفر برای تمام offerهای صریحاً مجاز وجود دارد؛ absence یا TTL unset یعنی `UNKNOWN`. دادهٔ stale/unknown هیچ ادعای قطعیت نمی‌دهد. محاسبهٔ واحد در `apps/api/src/inventory/availability.ts` است و تست شده است.

## درخواست تکرارپذیر و خطا

- ایجاد سفارش/رزرو، پرداخت، refund، inventory adjustment و job command، idempotency scope دارد؛ `Idempotency-Key` با TTL/retention مصوب، request hash، نتیجهٔ قبلی و key collision rule.
- `GET`های قابل صفحه‌بندی limit/maximum، cursor opaque یا page strategy یکسان؛ فیلتر/sort field allowlist؛ body size/rate limit محدود.
- Error envelope ثابت و بدون stack/PII/secret:

```json
{"error":{"code":"PRICE_CHANGED","message":"مبلغ نیازمند تأیید دوباره است.","correlationId":"example-only"}}
```

نمونه فقط قراردادی است. `400` validation، `401` unauthenticated، `403` unauthorized، `404` resource، `409` state/version conflict، `422` domain rule و `429` rate-limited قابل بررسی‌اند؛ policy دقیق status code در OpenAPI و با client توافق شود. خطای payment/stock نامعلوم success/failure قطعی را جعل نمی‌کند.

## امنیت API

- Authenticate/authorize در server برای هر route، scope و رکورد؛ hidden button جایگزین مجوز نیست.
- Request schema validation و output encoding؛ SQL parametrized/ORM، allowlist query، pagination limits و mass-assignment protection.
- Session cookie اگر انتخاب شد `HttpOnly`, `Secure`, `SameSite` و CSRF؛ CORS deny-by-default و same-origin تا تصمیم خلاف.
- `X-Request-ID` یا correlation ID از server تولید/validate می‌شود؛ client id مورد اعتماد نیست. Log آن را به domain/audit/job می‌رساند، اما PII نمی‌برد.
- Webhook دارای امضا/secret rotation، timestamp/replay guard، size/time limit و reference unique؛ validate server-to-server.
- Browser فقط relative/same-origin route مصرف کند؛ host داخلی/localhost/credential در response عمومی قرار نمی‌گیرد.

## OpenAPI و تست قرارداد

Nest Swagger سند runtime را در `/api/docs` تولید می‌کند و controllerها با `ApiOperation/ApiQuery/ApiTags` مشخص شده‌اند. Migration، DTO validation، unit tests availability/cost/ledger، RBAC metadata، privacy projection و UI helper tests در repository وجود دارد. Static OpenAPI contract diff، PostgreSQL واقعی، supplier adapter implementation، sandbox callback و CI contract gate در این Mission اجرا/ساخته نشده‌اند؛ تأیید PostgreSQL واقعی صریحاً انجام‌نشده است.

## Administrative operations (Mission 9 incremental)

`GET /api/v1/admin/operations/dashboard?from=<ISO>&to=<ISO>` returns persisted order/payment/product/category/inventory/supplier snapshot/shipment/after-sales summaries and recent audit activity. Dates default to the last 30 days; ranges are capped at 366 days. Confirmed sales use successful local payments' `confirmedAt`, grouped by currency as exact integer minor units; the comparison period is the prior equal-length interval and is omitted when there is no historical paid data. Trend points are grouped by day/currency. Supplier-reported snapshots are separate from physical inventory; stale count is `null` when no TTL is configured.

`GET /api/v1/admin/operations/orders?q=&status=&paymentStatus=&shipmentStatus=&from=&to=&page=&pageSize=` provides paginated order snapshots, customer identifiers, reservation timestamps, payment/shipment events and order history. `PATCH /api/v1/admin/operations/orders/:id/cancel` permits only pending orders with unreleased reservations; it reuses the customer service's serializable reservation release and records an admin audit event. It does not cancel paid orders or issue refunds.

`GET /api/v1/admin/operations/customers?q=&page=&pageSize=` returns minimized profiles, recent order summaries, and net successful payment totals grouped by currency. `GET /api/v1/admin/operations/customers/:id/orders?page=&pageSize=` returns paginated complete order history with snapshots and payment/shipment events. No endpoint exposes password hashes or session/authentication records. Customer account status/suspension/deletion is not supported by the schema and remains unimplemented. Dashboard access is restricted to owner/admin/store-admin roles because its aggregation includes financial and inventory data; order snapshots exclude finance-only roles to avoid unnecessary address/customer disclosure. Commerce shipping uses `GET /api/v1/admin/commerce/shipments?q=&status=&page=&pageSize=` and `GET /api/v1/admin/commerce/ready-to-ship` (confirmed orders without any shipment); status changes still pass the existing transition validator and tracking rules. After-sales uses `GET /api/v1/admin/commerce/after-sales?q=&status=&type=&page=&pageSize=` for filtered/paginated cases; internal replies and transitions require support-capable roles.

All endpoints require an admin session, CSRF guard and explicit server-side role metadata. Orders and customers use narrower role lists than the dashboard. Refund/shipping/after-sales mutations continue to use the existing commerce service transition rules and are gated by per-operation roles in `AdminCommerceController`. `GET /api/v1/admin/commerce/after-sales?q=&status=&type=&page=&pageSize=` filters/paginates cases by permitted case/customer/order text and the existing status/type enums; internal notes and transitions remain limited to support-capable roles.

## Local intelligence (Mission 10)

- `POST /api/v1/intelligence/discover` body `{ "request": string }`, 1–1200 chars. Returns deterministic local advisory results from published catalog records; excludes OUT_OF_STOCK, STALE and UNKNOWN statuses. No model/provider runs.
- `POST /api/v1/intelligence/compare` body `{ "slugs": string[] }`, 2–4 products. Returns published product specification arrays and missing slugs.
- `POST /api/v1/intelligence/support` body `{ "question": string }`. Abstains when no approved information source exists and escalates.
- `GET /api/v1/admin/intelligence/catalog-quality` requires admin session, CSRF policy, and OWNER, ADMIN, STORE_ADMIN, CATALOG_EDITOR, or CATALOG_VIEWER role. Read-only catalog completeness report.

All endpoints are subject to API throttling. No customer/order data is used. Current price and stock must be checked on the product detail page.
