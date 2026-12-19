import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { RolesGuard } from './roles.guard';
import { AdminRole } from '@prisma/client';
import { REQUIRED_ROLES_KEY } from './roles.decorator';
import { AdminCatalogController } from '../catalog/admin-catalog.controller';
import { InventoryController } from '../inventory/inventory.controller';
import { SupplierController } from '../suppliers/supplier.controller';
import { AdminCommerceController } from '../commerce/commerce.controller';
import { AdminOpsController } from '../admin-ops/admin-ops.controller';

function allowed(controller: object, handler: string): AdminRole[] { return Reflect.getMetadata(REQUIRED_ROLES_KEY, (controller as any).prototype[handler]) ?? []; }
function assertAccess(controller: object, handler: string, yes: AdminRole[], no: AdminRole[]) {
  const roles = allowed(controller, handler);
  for (const role of yes) expect(roles, `${AdminRole[role]} must access ${handler}`).toContain(role);
  for (const role of no) expect(roles, `${AdminRole[role]} must not access ${handler}`).not.toContain(role);
}

describe('administrative route role matrix', () => {
  it('enforces least privilege for representative catalog, stock, supplier, order, refund and support actions', () => {
    const roles = Object.values(AdminRole);
    const all: AdminRole[] = [AdminRole.OWNER, AdminRole.ADMIN, AdminRole.PRODUCT_MANAGER, AdminRole.INVENTORY_MANAGER, AdminRole.ORDER_MANAGER, AdminRole.SUPPORT_AGENT, AdminRole.FINANCE_MANAGER];
    assertAccess(AdminCatalogController, 'createProduct', [AdminRole.OWNER, AdminRole.ADMIN, AdminRole.PRODUCT_MANAGER], all.filter(x => !([AdminRole.OWNER, AdminRole.ADMIN, AdminRole.PRODUCT_MANAGER] as AdminRole[]).includes(x)));
    assertAccess(AdminCatalogController, 'changePrice', [AdminRole.OWNER, AdminRole.PRODUCT_MANAGER], all.filter(x => !([AdminRole.OWNER, AdminRole.PRODUCT_MANAGER] as AdminRole[]).includes(x)));
    assertAccess(AdminCatalogController, 'publishProduct', [AdminRole.OWNER, AdminRole.PRODUCT_MANAGER], all.filter(x => !([AdminRole.OWNER, AdminRole.PRODUCT_MANAGER] as AdminRole[]).includes(x)));
    assertAccess(InventoryController, 'movement', [AdminRole.OWNER, AdminRole.ADMIN, AdminRole.INVENTORY_MANAGER], all.filter(x => !([AdminRole.OWNER, AdminRole.ADMIN, AdminRole.INVENTORY_MANAGER] as AdminRole[]).includes(x)));
    assertAccess(SupplierController, 'changeCost', [AdminRole.OWNER], all.filter(x => x !== AdminRole.OWNER));
    assertAccess(AdminOpsController, 'cancelPendingOrder', [AdminRole.OWNER, AdminRole.ADMIN, AdminRole.ORDER_MANAGER], all.filter(x => !([AdminRole.OWNER, AdminRole.ADMIN, AdminRole.ORDER_MANAGER] as AdminRole[]).includes(x)));
    assertAccess(AdminCommerceController, 'refund', [AdminRole.OWNER, AdminRole.FINANCE_MANAGER], all.filter(x => !([AdminRole.OWNER, AdminRole.FINANCE_MANAGER] as AdminRole[]).includes(x)));
    assertAccess(AdminCommerceController, 'updateCase', [AdminRole.OWNER, AdminRole.SUPPORT_AGENT], all.filter(x => !([AdminRole.OWNER, AdminRole.SUPPORT_AGENT] as AdminRole[]).includes(x)));
    assertAccess(AdminCatalogController, 'audit', [AdminRole.OWNER], [AdminRole.ADMIN, AdminRole.PRODUCT_MANAGER, AdminRole.INVENTORY_MANAGER, AdminRole.ORDER_MANAGER, AdminRole.SUPPORT_AGENT, AdminRole.FINANCE_MANAGER]);
    expect(roles).toContain(AdminRole.OWNER);
  });

  it('returns allow for a permitted authenticated role and forbidden for an explicitly denied one', () => {
    const metadata = [AdminRole.OWNER, AdminRole.FINANCE_MANAGER];
    const guard = new RolesGuard({ getAllAndOverride: () => metadata } as any);
    const context = (role?: AdminRole) => ({ getHandler: () => ({}), getClass: () => ({}), switchToHttp: () => ({ getRequest: () => role ? { admin: { role } } : { admin: undefined } }) }) as any;
    expect(guard.canActivate(context(AdminRole.FINANCE_MANAGER))).toBe(true);
    expect(() => guard.canActivate(context(AdminRole.SUPPORT_AGENT))).toThrow(ForbiddenException);
    expect(() => guard.canActivate(context())).toThrow(ForbiddenException);
  });
});
