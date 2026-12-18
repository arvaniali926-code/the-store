# جداسازی snapshot تأمین‌کننده و موجودی فیزیکی

**وضعیت:** مدل و مسیرهای محلی Mission 5؛ policyهای TTL، safety stock و فروش از منبع همچنان نیازمند مالک‌اند. هیچ همگام‌سازی یا workflow سفارش مشتری ساخته نشده است.

```mermaid
flowchart LR
    subgraph SupplierSide["مدیریت تأمین: گزارش منبع"]
      Offer["SupplierOffer به variant دقیق"] --> Manual["ثبت دستی snapshot"]
      Manual --> Review{"بازبینی مدیر"}
      Review -->|"رد / بدون مقدار"| Unknown["REJECTED / UNKNOWN"]
      Review -->|"تأیید با reviewer و زمان"| Verified["VERIFIED snapshot"]
      Verified --> TTL{"TTL تنظیم شده و reportedAt تازه؟"}
      TTL -->|"خیر / کهنه / آینده"| Stale["STALE / UNKNOWN"]
      TTL -->|"بله"| Fresh["FRESH supplier report"]
    end

    subgraph StoreSide["موجودی فروشگاه: فیزیکی مستقل"]
      Receipt["رسید فیزیکی پذیرفته‌شدهٔ دستی"] --> Ledger["InventoryLedger: actor / reason / ref / before-after"]
      Count["شمارش فیزیکی مستند"] --> Adjustment["ADJUSTMENT command"]
      Adjustment --> Ledger
      Ledger --> Balance["InventoryBalance"]
      Balance --> Formula["sellable = max(0, onHand - reserved - quarantined - damaged - safetyStock)"]
      Discrepancy["InventoryDiscrepancy"] -.->|"بدون تغییر خودکار balance"| Balance
      Formula --> Ready["READY_TO_SHIP"]
    end

    Fresh --> Gate{"سیاست سراسری فعال + offer صریحاً orderable؟"}
    Gate -->|"بله و مقدار مثبت"| Orderable["ORDERABLE · نه سفارش ساخته‌شده"]
    Gate -->|"بله و همهٔ گزارش‌ها صفر"| Out["OUT_OF_STOCK"]
    Gate -->|"خیر / داده ناکافی"| PublicUnknown["UNKNOWN / STALE"]
    Stale --> PublicUnknown
    Unknown --> PublicUnknown
```

هیچ پیوندی از گزارش/تأیید supplier به balance فیزیکی وجود ندارد؛ فقط commandهای مستقل `RECEIPT` پس از پذیرش و `ADJUSTMENT` پس از شمارش مستند می‌توانند onHand را تغییر دهند. `ORDERABLE` فقط وضعیت اطلاعاتی است؛ در Mission 5 cart، checkout، سفارش مشتری یا تعهد تحویل وجود ندارد. مرجع جزئیات: [موجودی و تأمین](../inventory-and-supply.md) و [ADR-0005/0010/0011](../adr/README.md).
