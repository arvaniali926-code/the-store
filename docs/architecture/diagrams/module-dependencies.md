# وابستگی ماژول‌ها در modular monolith

**Status:** proposed dependency graph; contracts are conceptual, not implemented.

```mermaid
flowchart LR
    Web["Web / API boundary"] --> App["Application orchestration"]

    subgraph Domain["ماژول‌های دامنه؛ یک codebase و ownership جدا"]
      Catalog["Catalog"]
      Pricing["Pricing & Cost"]
      Supplier["Supplier & Procurement"]
      Inventory["Inventory"]
      Orders["Cart, Checkout & Orders"]
      Payments["Payments & Reconciliation"]
      Customer["Customer"]
      Fulfillment["Fulfillment & After-sales"]
      Content["Content"]
      Notifications["Notifications"]
      Reporting["Reporting / Analytics"]
      Audit["Audit contract"]
      Outbox["Outbox / domain events"]
    end

    App --> Catalog
    App --> Pricing
    App --> Inventory
    App --> Orders
    App --> Payments
    App --> Customer
    App --> Fulfillment
    App --> Content
    Supplier --> Catalog
    Payments --> Orders
    Orders --> Outbox
    Payments --> Outbox
    Supplier --> Outbox
    Fulfillment --> Outbox
    Outbox --> Inventory
    Outbox --> Orders
    Outbox --> Notifications
    Outbox --> Reporting
    App --> Audit
    Supplier --> Audit
    Inventory --> Audit
    Orders --> Audit
    Payments --> Audit
    Fulfillment --> Audit
```

پیکان `Payments --> Orders` فقط read contract برای payment context است؛ status برگشتی از event/outbox به handler مالک می‌رسد. ماژول‌ها جدول دیگران را مستقیماً update نمی‌کنند. Application orchestration در transaction boundaryهای دقیق هماهنگ می‌کند؛ event delivery at-least-once فرض می‌شود و consumer باید idempotent باشد.
