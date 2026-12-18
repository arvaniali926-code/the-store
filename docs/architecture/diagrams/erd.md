# ERD مفهومی

**Status:** proposed conceptual ERD؛ schema، FK، retention و migrations تصویب/ساخته نشده‌اند. `SupplierSnapshot` عمداً به `InventoryBalance` متصل نیست.

```mermaid
erDiagram
    BRAND ||--o{ PRODUCT : has
    PRODUCT ||--|{ PRODUCT_VARIANT : configures
    PRODUCT_VARIANT ||--o{ VARIANT_SPECIFICATION : describes
    SPECIFICATION_DEFINITION ||--o{ VARIANT_SPECIFICATION : defines

    PRODUCT_VARIANT ||--o{ PRICE_VERSION : priced_by
    SUPPLIER ||--o{ SUPPLIER_OFFER : lists
    PRODUCT_VARIANT ||--o{ SUPPLIER_OFFER : mapped_to
    SUPPLIER_OFFER ||--o{ SUPPLIER_SNAPSHOT : reports
    SUPPLIER ||--o{ PURCHASE_ORDER : receives
    PURCHASE_ORDER ||--|{ PURCHASE_ORDER_LINE : contains
    PRODUCT_VARIANT ||--o{ PURCHASE_ORDER_LINE : ordered
    PURCHASE_ORDER ||--o{ GOODS_RECEIPT : fulfilled_by
    GOODS_RECEIPT ||--|{ GOODS_RECEIPT_LINE : counts
    PURCHASE_ORDER_LINE ||--o{ GOODS_RECEIPT_LINE : reconciles

    PRODUCT_VARIANT ||--o{ INVENTORY_BALANCE : counted_as
    INVENTORY_BALANCE ||--o{ INVENTORY_MOVEMENT : changes_by
    PRODUCT_VARIANT ||--o{ INVENTORY_MOVEMENT : moved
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
    SUPPLIER {
      string supplier_id PK
      string state
    }
    SUPPLIER_OFFER {
      string offer_id PK
      string supplier_id FK
      string variant_id FK
      string source_sku
    }
    SUPPLIER_SNAPSHOT {
      string snapshot_id PK
      string offer_id FK
      int reported_qty
      string source_state
      datetime observed_at
      datetime valid_until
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
      string balance_id PK
      string variant_id FK
      string location_id
      int on_hand
      int reserved
      int quarantined
    }
    INVENTORY_MOVEMENT {
      string movement_id PK
      string variant_id FK
      int delta_qty
      string reason
      datetime occurred_at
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

برای semantic invariants و immutable snapshots به [مدل داده](../data-model.md) و [money](../money-and-pricing.md) رجوع کنید؛ این تصویر جداول نهایی یا نسخهٔ legal retention را تعیین نمی‌کند.
