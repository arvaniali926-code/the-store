# Administrative roles and authorization

`AdminRole` supports `OWNER`, `ADMIN`, `PRODUCT_MANAGER`, `INVENTORY_MANAGER`, `ORDER_MANAGER`, `SUPPORT_AGENT`, and `FINANCE_MANAGER`, alongside the legacy specialist roles and `STORE_ADMIN`. New role values are never assigned automatically. There is no admin user/role provisioning endpoint in this application; do not assign these roles without an authorized out-of-band owner process.

## Enforced route boundaries

All protected operations below retain `AdminSessionGuard`, `AdminCsrfGuard` (including safe read handling), and `RolesGuard`; the UI is not the security boundary. `RequireRoles` on controller methods is the effective route policy. `ADMIN_PERMISSIONS` is returned by auth introspection and serves as a permission catalogue, but must not be mistaken for automatic permission inference; route metadata is explicit and tested.

- `OWNER`: privileged routes, including administrative order cancellation, payment refunds, and audit access.
- `ADMIN`: general catalog editing (not price changes/publication unless separately permitted), inventory operations except alert-rule administration, supplier management excluding purchase-cost history/mutations, order cancellation, payments read, shipment read, after-sales read, customer/order read.
- `PRODUCT_MANAGER`: catalog authoring, price, taxonomy and publication workflows; denied financial, inventory, supplier-cost and customer-sensitive operations.
- `INVENTORY_MANAGER`: inventory adjustment/alert/discrepancy workflows and supplier stock-snapshot workflows; no customer or financial access.
- `ORDER_MANAGER`: order read/cancellation, shipping and shipment operations; no refunds or customer account changes.
- `SUPPORT_AGENT`: customer/order read and after-sales cases/replies; no refunds, product or inventory mutation.
- `FINANCE_MANAGER`: payment/refund visibility and refund operations; no order-detail/customer profile endpoints, inventory, catalog, shipping mutation or support-case mutation.

Legacy `STORE_ADMIN` and domain-specific roles are retained with their existing capabilities for backward compatibility. The `OWNER` role can invoke privileged operational routes; new user creation and role assignment remain unsupported. The audit log exposes only recent event metadata to the dashboard, while catalog audit access remains restricted to `OWNER` and legacy `STORE_ADMIN`.

## Actual workflow limitations

Administrative order cancellation is limited to pending orders with an active reservation: it uses the existing serializable reservation-release path, writes the order event and inventory ledger through that path, and appends an admin audit event. It cannot cancel confirmed orders or initiate refunds. Existing commerce services continue to own refund, shipping and after-sales transitions.

Customer records do not have an enabled/disabled account status field or safe suspension/deletion workflow. Customer admin operations are read-only; the UI reports only existing registration/profile update dates and recent/full paginated order history. Do not infer account status from authentication/session data. No passwords, session tokens, or session records are returned.

Dashboard confirmed-sales values use successful local payments by `confirmedAt`, grouped by currency and exact minor units; refunds remain separately grouped per currency. Comparison is shown only when prior-period successful payments exist. Product/category counts are current catalog snapshots, not date-range sales metrics. Supplier snapshot counts are reported independently from physical on-hand inventory; no staleness threshold is assumed when policy is unset.
