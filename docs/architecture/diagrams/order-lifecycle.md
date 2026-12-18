# توالی مفهومی checkout/payment آینده

**Status:** future sequence، صرفاً معماری؛ هیچ API/provider/order اجرایی نیست. Payment policy و supplier-sourced sale نیازمند approval مالک است.

```mermaid
sequenceDiagram
    autonumber
    actor Customer as مشتری
    participant Web as Web same-origin
    participant App as Checkout orchestration
    participant Catalog as Catalog contract
    participant Pricing as Pricing contract
    participant Inventory as Inventory contract
    participant Orders as Order module
    participant Payment as Payment module
    participant PSP as Provider adapter (نامشخص)

    Note over App,Inventory: order ID از قبل ساخته می‌شود؛ reservation و order snapshot در یک DB transaction کوتاه commit یا rollback می‌شوند. Provider call پس از commit است.
    Customer->>Web: انتخاب SKU و ارسال checkout
    Web->>App: درخواست quote با شناسه idempotency
    App->>Catalog: دریافت variant منتشرشده و snapshot مشخصات
    Catalog-->>App: SKU/state/version یا رد
    App->>Pricing: دریافت price quote و unit
    Pricing-->>App: amount/currency/unit/version/expiry
    App->>Inventory: بازاعتبارسنجی و reserve اتمی برای order reference
    alt Stock ناکافی یا نامعلوم
        Inventory-->>App: conflict / unknown, بدون وعدهٔ فروش
        App-->>Web: خطای قابل اقدام؛ order/payment ایجاد نشود
    else رزرو مجاز طبق policy مصوب
        Inventory-->>App: reservation ID و expiry
        App->>Orders: ثبت order و immutable price/product/address snapshots
        Orders-->>App: order awaiting payment
        App->>Payment: ایجاد attempt یکتا برای مبلغ snapshot
        Payment->>PSP: initiate via adapter (فقط پس از contract/approval)
        PSP-->>Payment: redirect/reference یا پاسخ نامعلوم
        Payment-->>App: attempt pending, provider response مدرک نهایی نیست
        App-->>Web: ادامه امن به مرحلهٔ پرداخت
        PSP->>Payment: callback/notification
        Payment->>PSP: verify server-to-server + amount/order match
        alt نتیجهٔ verifyشده موفق
            Payment-->>Orders: outcome event از outbox، idempotent
            Orders-->>App: وضعیت order پس از event تطبیق‌شده
        else timeout یا نتیجه نامعلوم
            Payment-->>Orders: وضعیت pending/unknown برای reconciliation
            Orders-->>App: pending/unknown؛ retry خودکار ممنوع
        end
    end
    Web->>App: خواندن بعدی وضعیت order با احراز و مالکیت سمت server
    App->>Orders: query وضعیت جاری
    Orders-->>App: وضعیت verified یا pending/unknown
    App-->>Web: پاسخ امن بر اساس وضعیت ذخیره‌شده
```

پیکان‌ها مفهومی‌اند؛ مرز transaction بین Order/Inventory، compensation در شکست storage، TTL رزرو و پرداخت نامعلوم هنوز نیازمند owner/engineering review است. پیشنهاد این نمودار، ذخیرهٔ order و reservation در یک DB transaction کوتاه و فراخوانی provider فقط پس از commit است. Duplicate callback/retry باید idempotent باشد. جزئیات در [API](../api-contracts.md)، [money](../money-and-pricing.md) و [inventory](../inventory-and-supply.md) است.
