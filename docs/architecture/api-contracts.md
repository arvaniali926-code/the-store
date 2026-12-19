# قراردادهای API نسخه‌دار و پیاده‌سازی Mission 5–7

- **وضعیت:** مسیر عمومی catalog، endpointهای مدیریتی supplier/inventory و مسیرهای مشتری/سبد/سفارش آزمایشی در `/api/v1` پیاده‌سازی شده‌اند؛ پرداخت/provider integration ساخته نشده است.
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
| Cart/checkout | `/carts`, `/checkout/quotes`, `/orders` | ساخته نشده؛ idempotency، expiry، revalidation و policy مالک لازم است |
| Customer/payment/shipping | `/me`, `/orders/{id}/payment-attempts`, callbacks | ساخته نشده؛ مالکیت، signature/replay، provider و سیاست حقوقی هنوز بازند |
| Supplier source | `SupplierSourceAdapter` interface | interface آینده فقط؛ implementation، credential، polling، import، callback و outbound اتصال ندارند |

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
