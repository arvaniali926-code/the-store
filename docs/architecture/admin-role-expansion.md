# Administrative role expansion

The administrator role enum now reserves `ORDER_MANAGER`, `SUPPORT_AGENT`, and `FINANCE_MANAGER` for future least-privilege workflows. `ADMIN_PERMISSIONS` is a total role-to-permission map, so new roles must receive explicit permissions there before they can use permission-aware features. Existing protected admin routes still require the roles declared by their controllers; the added roles are not implicitly granted access to existing catalog, inventory, or commerce operations.

This migration only adds enum values. It creates no users, grants no role to an existing account, and does not change authentication, session, or customer data. The commerce endpoints remain restricted to `STORE_ADMIN` until their route policies are deliberately refactored to enforce operation-level permissions. Do not create demo accounts to exercise these roles.
