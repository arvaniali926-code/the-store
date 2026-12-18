# ERD: مدل‌های پیاده‌شده و دامنه‌های مفهومی آینده

**وضعیت:** کاتالوگ Mission 4 و supplier/inventory Mission 5 دارای Prisma schema/migration هستند؛ سفارش، مشتری، پرداخت و fulfillment در ادامهٔ نمودار فقط target مفهومی‌اند. `SupplierStockSnapshot` عمداً هیچ رابطه‌ای با `InventoryBalance` ندارد؛ فقط `RECEIPT` فیزیکی یا `ADJUSTMENT` مستند می‌تواند از command مستقل balance/ledger را تغییر دهد.

```mermaid
erDiagram
    BRAND ||--o{ PRODUCT : has
    PRODUCT ||--|{ PRODUCT_VARIANT : configures
    PRODUCT_VARIANT ||--o{ VARIANT_SPECIFICATION : describes
    SPECIFICATION_DEFINITION ||--o{ VARIANT_SPECIFICATION : defines

    PRODUCT_VARIANT ||--o{ PRICE_VERSION : priced_by
    SUPPLIER_CATEGORY o|--o{ SUPPLIER : classifies
    SUPPLIER ||--o{ SUPPLIER_OFFER : lists
    PRODUCT_VARIANT ||--o{ SUPPLIER_OFFER : mapped_to
    SUPPLIER_OFFER ||--o{ SUPPLIER_COST_HISTORY : versions_cost
    SUPPLIER_OFFER ||--o{ SUPPLIER_STOCK_SNAPSHOT : reports_only
    SUPPLIER ||--o{ PURCHASE_ORDER : receives
    PURCHASE_ORDER ||--|{ PURCHASE_ORDER_LINE : contains
    PRODUCT_VARIANT ||--o{ PURCHASE_ORDER_LINE : ordered
    PURCHASE_ORDER ||--o{ GOODS_RECEIPT : fulfilled_by
    GOODS_RECEIPT ||--|{ GOODS_RECEIPT_LINE : counts
    PURCHASE_ORDER_LINE ||--o{ GOODS_RECEIPT_LINE : reconciles

    PRODUCT_VARIANT ||--o| INVENTORY_BALANCE : physical_count
    PRODUCT_VARIANT ||--o{ INVENTORY_LEDGER : moved
    PRODUCT_VARIANT ||--o{ INVENTORY_DISCREPANCY : reconciles
    INVENTORY_ALERT_RULE }o..o{ INVENTORY_BALANCE : evaluates
    INVENTORY_RESERVATION ||--|{ RESERVATION_LINE : contains
    PRODUCT_VARIANT ||--o{ RESERVATION_LINE : reserves

    CUSTOMER ||--o{ CUSTOMER_ADDRESS : owns
    CUSTOMER ||--o{ CART : has
    CART ||--o{ CART_LINE : contains
    PRODUCT_VARIANT ||--o{ CART_LINE : selected
    CUSTOMER ||--o{ SALES_ORDER : places
    SALES_ORDER ||--|{ ORDER_LINE_SNAPSHOT : freezes
    PRODUCT_VARIANT o|--o{ ORDER_LINE_SNAPSHOT : source_identity
    SALES_ORDER ||--|| ORDER_ADDRESS_SNAPSHOT : freezes
    SALES_ORDER ||--o{ ORDER_QUOTE_SNAPSHOT : validated_by
    SALES_ORDER ||--o{ INVENTORY_RESERVATION : requests
    SALES_ORDER ||--o{ PAYMENT_ATTEMPT : pays_by
    PAYMENT_ATTEMPT ||--o{ REFUND_TRANSACTION : refunds
    SALES_ORDER ||--o{ SHIPMENT : fulfills
    SALES_ORDER ||--o{ RETURN_REQUEST : return_process
    ORDER_LINE_SNAPSHOT ||--o{ WARRANTY_CASE : covered_by

    BRAND {
      string brand_id PK
      string name
      string state
    }
    PRODUCT {
      string product_id PK
      string brand_id FK
      string title_key
      string publish_state
    }
    PRODUCT_VARIANT {
      string variant_id PK
      string product_id FK
      string sku
      string part_number
      string state
    }
    SPECIFICATION_DEFINITION {
      string definition_id PK
      string type
      string unit_code
      int schema_version
    }
    VARIANT_SPECIFICATION {
      string variant_id FK
      string definition_id FK
      string value
      string provenance
    }
    PRICE_VERSION {
      string price_id PK
      string variant_id FK
      bigint amount_units
      string currency_unit
      datetime effective_at
    }
    SUPPLIER_CATEGORY {
      string id PK
      string extensible_key UK
      string name
    }
    SUPPLIER {
      string id PK
      string category_id FK
      string name
      string private_contact_fields
      string status
    }
    SUPPLIER_OFFER {
      string id PK
      string supplier_id FK
      string variant_id FK
      string supplier_sku
      decimal purchase_amount
      string purchase_currency
    }
    SUPPLIER_COST_HISTORY {
      string id PK
      string offer_id FK
      decimal previous_amount
      decimal new_amount
      string old_new_currencies
      string source_actor_reason
      datetime created_at
    }
    SUPPLIER_STOCK_SNAPSHOT {
      string id PK
      string offer_id FK
      int reported_qty_nullable
      string source
      string verification_state
      datetime reported_at
      datetime received_at
      string reviewer_id
    }
    PURCHASE_ORDER {
      string po_id PK
      string supplier_id FK
      string state
    }
    PURCHASE_ORDER_LINE {
      string po_line_id PK
      string po_id FK
      string variant_id FK
      int ordered_qty
    }
    GOODS_RECEIPT {
      string receipt_id PK
      string po_id FK
      datetime received_at
    }
    GOODS_RECEIPT_LINE {
      string receipt_line_id PK
      string receipt_id FK
      string po_line_id FK
      int accepted_qty
      int quarantined_qty
    }
    INVENTORY_BALANCE {
      string id PK
      string variant_id FK_UK
      int on_hand
      int reserved
      int quarantined
      int damaged
      int safety_stock
      int version
    }
    INVENTORY_LEDGER {
      string id PK
      string variant_id FK
      string event_type
      int before_after_buckets
      string reason_reference_actor
      datetime created_at
    }
    INVENTORY_DISCREPANCY {
      string id PK
      string variant_id FK
      int expected_count_nullable
      int observed_count
      string state_source_notes
    }
    INVENTORY_POLICY {
      string singleton_id PK
      int snapshot_ttl_minutes_nullable
      bool supplier_stock_orderable_default_false
    }
    INVENTORY_ALERT_RULE {
      string id PK
      string rule_key UK
      int threshold
      bool active_default_false
    }
    INVENTORY_RESERVATION {
      string reservation_id PK
      string order_id FK
      datetime expires_at
      string state
    }
    RESERVATION_LINE {
      string reservation_line_id PK
      string reservation_id FK
      string variant_id FK
      int quantity
    }
    CUSTOMER {
      string customer_id PK
      string identity_ref
    }
    CUSTOMER_ADDRESS {
      string address_id PK
      string customer_id FK
      string address_fields
    }
    CART {
      string cart_id PK
      string customer_id FK
      string state
    }
    CART_LINE {
      string cart_line_id PK
      string cart_id FK
      string variant_id FK
      int quantity
    }
    SALES_ORDER {
      string order_id PK
      string customer_id FK
      string state
      bigint amount_units
      string currency_unit
    }
    ORDER_LINE_SNAPSHOT {
      string order_line_id PK
      string order_id FK
      string sku_snapshot
      string spec_snapshot
      bigint unit_amount
      int quantity
    }
    ORDER_ADDRESS_SNAPSHOT {
      string order_id PK
      string address_snapshot
      datetime captured_at
    }
    ORDER_QUOTE_SNAPSHOT {
      string quote_id PK
      string order_id FK
      bigint amount_units
      string source_versions
      datetime validated_at
    }
    PAYMENT_ATTEMPT {
      string attempt_id PK
      string order_id FK
      string state
      string provider_ref
    }
    REFUND_TRANSACTION {
      string refund_id PK
      string attempt_id FK
      bigint amount_units
      string state
    }
    SHIPMENT {
      string shipment_id PK
      string order_id FK
      string state
    }
    RETURN_REQUEST {
      string return_id PK
      string order_id FK
      string state
      datetime requested_at
    }
    WARRANTY_CASE {
      string case_id PK
      string order_line_id FK
      string policy_version
      string state
    }
```

موجودیت‌های supplier/inventory (به‌جز جداول order/receipt/reservation که هنوز مفهومی‌اند) با نام‌های Prisma در [migration M5](../../../apps/api/prisma/migrations/20261218133000_supplier_inventory/migration.sql) پیاده شده‌اند. خط dotted برای alert فقط وابستگی محاسباتی query است، نه FK. برای invariantهای معنایی و retention به [مدل داده](../data-model.md)، [تأمین و موجودی](../inventory-and-supply.md) و [ADRها](../adr/README.md) رجوع کنید؛ این نمودار تصویب حسابداری/حقوقی یا ساخت سفارش/PO را نشان نمی‌دهد.
