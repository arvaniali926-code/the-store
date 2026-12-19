import { AdminRole } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { ADMIN_PERMISSIONS } from '../common/catalog-helpers';
import { REQUIRED_ROLES_KEY } from '../common/roles.decorator';
import { SupplierController } from './supplier.controller';

describe('supplier API role boundary', () => {
  it('keeps private commercial reads and supplier management to supplier managers or store admins', () => {
    const costRoles = Reflect.getMetadata(REQUIRED_ROLES_KEY, SupplierController.prototype.changeCost) as AdminRole[];
    const detailRoles = Reflect.getMetadata(REQUIRED_ROLES_KEY, SupplierController.prototype.get) as AdminRole[];
    expect(costRoles).toEqual([AdminRole.OWNER, AdminRole.SUPPLIER_MANAGER, AdminRole.STORE_ADMIN]);
    expect(costRoles).not.toContain(AdminRole.ADMIN);
    expect(detailRoles).toContain(AdminRole.ADMIN);
  });

  it('allows inventory managers to review supplier snapshots without granting purchase-cost permissions', () => {
    const reviewRoles = Reflect.getMetadata(REQUIRED_ROLES_KEY, SupplierController.prototype.reviewSnapshot) as AdminRole[];
    expect(reviewRoles).toContain(AdminRole.INVENTORY_MANAGER);
    expect(reviewRoles).not.toContain(AdminRole.ADMIN);
    expect(ADMIN_PERMISSIONS.INVENTORY_MANAGER).toContain('supplier:stock:write');
    expect(ADMIN_PERMISSIONS.INVENTORY_MANAGER).not.toContain('supplier:cost:read');
    expect(ADMIN_PERMISSIONS.INVENTORY_MANAGER).not.toContain('supplier:cost:write');
  });

  it('does not grant supplier or inventory APIs to catalog-only roles', () => {
    expect(ADMIN_PERMISSIONS.CATALOG_VIEWER).toEqual(['catalog:read']);
    expect(ADMIN_PERMISSIONS.CATALOG_EDITOR).not.toContain('supplier:read');
    expect(ADMIN_PERMISSIONS.CATALOG_PRICE_MANAGER).not.toContain('supplier:cost:read');
    expect(ADMIN_PERMISSIONS.CATALOG_PUBLISHER).not.toContain('inventory:read');
  });
});
