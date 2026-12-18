# System context

**Status:** modular monolith/catalog/supplier/inventory routes have local implementation; provider boxes remain future-only interfaces and none is selected or connected. Runtime demo uses PGlite; PostgreSQL compatibility is not verified here.

```mermaid
flowchart LR
    Customer["مشتری"]
    Staff["کاربر داخلی با نقش محدود"]
    Store["فروشگاه لپ‌تاپ تک‌مالک"]
    Web["Web: storefront و پنل داخلی"]
    API["NestJS API: catalog + admin supplier/inventory"]
    DB[("Prisma schema / migrations؛ PGlite local demo")]
    Worker["Worker / scheduler: هنوز ساخته نشده"]
    Media[("Object storage: provider نامشخص")]
    Pay["درگاه پرداخت: انتخاب‌نشده"]
    Supply["منبع تأمین: انتخاب‌نشده"]
    Carrier["شرکت حمل: انتخاب‌نشده"]
    Message["SMS/email: انتخاب‌نشده"]

    Customer -->|"HTTPS"| Web
    Staff -->|"HTTPS + احراز مجاز"| Web
    Web -->|"same-origin API"| API
    API -->|"transaction و domain contract"| DB
    API -->|"asset permission"| Media
    API -.->|"فقط interface آینده؛ بدون sync/client/credential"| Supply
    Worker -.->|"توسعهٔ مستقل پس از approval"| Pay
    Worker -.->|"توسعهٔ مستقل پس از قرارداد"| Carrier
    Worker -.->|"پس از تصمیم رضایت/کانال"| Message
    Store --- Web
    Store --- API
```

وب، API، پنل و migrationهای catalog/supplier/inventory در repository پیاده شده‌اند؛ runner demo DB را محلی اجرا می‌کند. Worker/outbox، supplier adapter concrete، پرداخت، carrier و پیام‌رسان وجود ندارند. پنل دستی است و هیچ sync یا call بیرونی انجام نمی‌دهد. برای مرز محیط‌ها به [deployment diagram](deployment.md) رجوع کنید.
