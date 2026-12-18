# جریان bucketهای inventory و supplier snapshot

**Status:** proposed semantics؛ supplier data جدا از فیزیکی فروشگاه. TTL/شرایط فروش مالکانه باز است.

```mermaid
flowchart LR
    subgraph SupplierSide["منبع تأمین: دادهٔ گزارش‌شده، نه موجودی فروشگاه"]
      Report["Reported snapshot"] --> Fresh{"در TTL و mapping معتبر؟"}
      Fresh -->|"نه / timeout"| Unknown["Stale / unknown"]
      Fresh -->|"بله"| Verify["Supplier-verified"]
      Verify --> Allocation["Supplier-allocated"]
      Unknown -.->|"refresh جدید"| Report
    end

    subgraph StoreSide["انبار فروشگاه: مقدار فیزیکی"]
      PO["Purchase order / inbound"] --> Receive["رسید فیزیکی"]
      Receive --> Inspect{"شمارش و بازرسی"}
      Inspect -->|"قبول"| OnHand["on_hand movement +"]
      Inspect -->|"آسیب / اختلاف"| Quarantine["quarantined"]
      OnHand --> Available["available_to_sell"]
      Quarantine --> Available
      Reserve["active reservation"] --> Available
      Available -->|"checkout اتمی"| Reserve
      Reserve -->|"paid verified"| Commit["committed to order"]
      Reserve -->|"cancel / TTL expiry"| Release["released once"]
      Release --> Available
    end

    Allocation -.->|"فقط پس از رسید فیزیکی و پذیرش؛ نه انتقال quantity"| Receive
```

`available_to_sell = max(0, on_hand - reserved - quarantined - safety_stock)`. هیچ پیکان/جمع مستقیمی از Report/Verified/Allocated به `on_hand` وجود ندارد؛ `Inbound` هم saleable نیست. برای policy دریافت/رزرو و وضعیت‌ها، [سند موجودی](../inventory-and-supply.md) مرجع است.
