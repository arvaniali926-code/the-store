# وابستگی ماژول‌ها در modular monolith

**وضعیت:** Catalog/Supplier/Inventory/Auth پیاده‌سازی محلی دارند؛ وابستگی‌های نقطه‌چین به future module مربوط‌اند و هنوز ساخته نشده‌اند.

```mermaid
flowchart LR
    Web["Next.js: storefront + admin UI"] -->|"same-origin /api/v1"| App["NestJS AppModule"]

    subgraph Implemented["ماژول‌های موجود در apps/api"]
      Catalog["CatalogModule"]
      Suppliers["SupplierModule"]
      Inventory["InventoryModule + AvailabilityService"]
      Auth["AuthModule: session / RBAC"]
      Prisma["PrismaModule / DB"]
      Audit["appendAudit helper"]
    end

    App --> Catalog
    App --> Suppliers
    App --> Inventory
    App --> Auth
    Catalog -->|"read-only availability projection"| Inventory
    Catalog --> Prisma
    Suppliers --> Prisma
    Inventory --> Prisma
    Suppliers -->|"transaction audit"| Audit
    Inventory -->|"transaction audit"| Audit
    Catalog -->|"transaction audit"| Audit
    Auth --> Prisma
    Audit --> Prisma

    Orders["Orders / Cart: خارج از Mission 5"]
    Payments["Payment: انتخاب‌نشده"]
    Worker["Worker / outbox: وجود ندارد"]
    SupplierAdapter["SupplierSourceAdapter interface فقط"]
    Orders -.-> Inventory
    Worker -.-> SupplierAdapter
    Worker -.-> Payments
```

`CatalogModule` پاسخ عمومی را با سرویس مشترک availability می‌سازد؛ هیچ cost/name/quantity خصوصی را برنمی‌گرداند. `SupplierModule` cost/snapshot را مدیریت می‌کند و snapshot را به balance نمی‌نویسد. `InventoryModule` balance/ledger/alert و discrepancy را نگه می‌دارد. هر سه فقط از Prisma/Audit همان codebase استفاده می‌کنند؛ event bus, outbox, worker یا supplier client ندارند.

Repository access دسترسی SQL مستقیم به جداول دیگر در application به‌صورت runtime-enforced boundary جدا نشده است؛ این نمودار مرز module و ownership منطقی را نشان می‌دهد، نه isolation چند سرویس.
