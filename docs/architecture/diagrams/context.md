# System context

**Status:** proposed target design. External provider boxes are interfaces/options only; none is selected or connected.

```mermaid
flowchart LR
    Customer["مشتری"]
    Staff["کاربر داخلی با نقش محدود"]
    Store["فروشگاه لپ‌تاپ تک‌مالک"]
    Web["Web: storefront و پنل داخلی"]
    API["API modular monolith"]
    DB[("PostgreSQL تراکنشی")]
    Worker["Worker / outbox consumer"]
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
    DB -->|"outbox"| Worker
    Worker -.->|"adapter بعد از approval"| Pay
    Worker -.->|"adapter بعد از قرارداد"| Supply
    Worker -.->|"adapter بعد از قرارداد"| Carrier
    Worker -.->|"adapter بعد از تصمیم consent"| Message
    Store --- Web
    Store --- API
```

محیط توسعه فعلی تنها یک DB local محدود به loopback دارد؛ هیچ Web/API/Worker/adapter در repository ساخته نشده است. برای مرز سرویس‌ها به [deployment diagram](deployment.md) رجوع کنید.
