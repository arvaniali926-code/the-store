# قراردادهای API پیشنهادی

- **وضعیت:** طرح REST/OpenAPI پیشنهادی؛ endpoint، auth method و implementation هنوز انتخاب/ساخته نشده‌اند.
- **نسخه / تاریخ:** 1.0 / 2026-12-18
- **قاعده:** API مرورگر منبع حقیقت قیمت/موجودی/مجوز نیست؛ تصمیم حساس در backend مالک دامنه است.

## سبک و naming

پیشنهاد: REST نسخه‌دار زیر `/api/v1`, JSON UTF-8 و قرارداد OpenAPI version-controlled. Resourceها و transitionهای دامنه مشخص‌اند؛ `POST /doEverything` یا endpoint عمومی CRUD بدون permission/domain state استفاده نشود. Breaking change نسخهٔ major route یا media type می‌خواهد؛ افزودن فیلد سازگار، deprecation با مهلت و telemetry. API هنوز وجود ندارد و نمونه‌های زیر قراردادی/غیرقابل‌فراخوانی‌اند.

## مرزهای resource (نمونهٔ آتی)

| حوزه | Read/write contract احتمالی | مجوز/احتیاط |
|---|---|---|
| Storefront | `GET /catalog/products`, `/catalog/products/{slug}`, `/catalog/search`, `/categories` | فقط دادهٔ منتشرشده؛ filter/sort allowlist و pagination؛ قیمت/stock با freshness metadata |
| Cart/checkout | `/carts`, `/carts/{id}/lines`, `/checkout/quotes`, `/orders` | identity/guest policy باز؛ `Idempotency-Key`؛ quote expiry و revalidation؛ cart معادل reserve نیست |
| Customer | `/me`, `/me/addresses`, `/me/orders` | server-side ownership check؛ IDOR negative tests؛ PII حداقلی |
| Payment | `/orders/{id}/payment-attempts`, provider return/callback ingress داخلی | browser redirect منبع قطعی نیست؛ signature/replay + server verification؛ payment unknown می‌ماند |
| Admin | `/admin/catalog/...`, `/admin/inventory/...`, `/admin/orders/...`, `/admin/audit/...` | MFA/role/record authorization و audit برای هر command؛ scope per module |
| Supplier/carrier | adapter callback/polling یا ingress جدا و محدود | فقط پس از قرارداد؛ allowlist/verification/rate limits؛ منبع داده در نتیجه حفظ شود |

این فهرست API تصمیمی برای ساخت همهٔ قابلیت‌ها یا فعال‌کردن درگاه نیست. به [معیارهای پذیرش](../product/ACCEPTANCE_CRITERIA.md) برای sequence آینده و D-10…D-16 برای providerها رجوع شود.

## قرارداد Money و availability

Money در response amount دقیق همراه `currency`, `unit`, `scale` و در صورت نیاز `display` دارد؛ از قیمت formatted شده به‌عنوان ورودی استفاده نمی‌شود. پیشنهاد فرمت در [پول و قیمت](money-and-pricing.md) است. Availability شامل نوع bucket، source/time/expiry، freshness status و اقدام مجاز است. `supplier_reported`/`verified`/`allocated` را `on_hand` معرفی نکند؛ stale مقدار فروش‌پذیر نیست.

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

در Mission 4: schema و exampleهای ساختگی در Git، generated clientها versioned، backward compatibility check در CI، contract test برای domain و adapter stubs. Sandbox/production callback تست، فقط بعد از قرارداد و owner approval؛ در این Mission API، OpenAPI file یا provider stub ساخته/متصل نشده است.
