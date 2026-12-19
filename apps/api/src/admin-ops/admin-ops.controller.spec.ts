import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { AdminRole } from '@prisma/client';
import { REQUIRED_ROLES_KEY } from '../common/roles.decorator';
import { AdminOpsController } from './admin-ops.controller';
import { ADMIN_PERMISSIONS } from '../common/catalog-helpers';

describe('AdminOpsController authorization policy', () => {
  it('allows explicit read roles and excludes unrelated/unknown roles at the backend boundary', () => {
    const roles = Reflect.getMetadata(REQUIRED_ROLES_KEY, AdminOpsController) as AdminRole[];
    for (const role of [AdminRole.OWNER, AdminRole.ADMIN, AdminRole.ORDER_MANAGER, AdminRole.SUPPORT_AGENT, AdminRole.FINANCE_MANAGER, AdminRole.INVENTORY_VIEWER]) expect(roles).toContain(role);
    expect(roles).not.toContain('NOT_A_ROLE');
    const dashboardRoles = Reflect.getMetadata(REQUIRED_ROLES_KEY, AdminOpsController.prototype.dashboard) as AdminRole[];
    expect(dashboardRoles).toEqual([AdminRole.OWNER, AdminRole.ADMIN, AdminRole.STORE_ADMIN]);
    const orderRoles = Reflect.getMetadata(REQUIRED_ROLES_KEY, AdminOpsController.prototype.orders) as AdminRole[];
    expect(orderRoles).not.toContain(AdminRole.FINANCE_MANAGER);
    const customerRoles = Reflect.getMetadata(REQUIRED_ROLES_KEY, AdminOpsController.prototype.customers) as AdminRole[];
    expect(customerRoles).toContain(AdminRole.SUPPORT_AGENT);
    expect(customerRoles).not.toContain(AdminRole.FINANCE_MANAGER);
    expect(customerRoles).not.toContain(AdminRole.INVENTORY_VIEWER);
    expect(ADMIN_PERMISSIONS[AdminRole.SUPPORT_AGENT]).not.toContain('refunds:manage');
    expect(ADMIN_PERMISSIONS[AdminRole.FINANCE_MANAGER]).not.toContain('catalog:write');
    expect(ADMIN_PERMISSIONS[AdminRole.PRODUCT_MANAGER]).not.toContain('orders:manage');
  });
});
