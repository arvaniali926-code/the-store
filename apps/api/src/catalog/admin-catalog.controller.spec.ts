import { ForbiddenException } from '@nestjs/common';
import { AdminRole } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import type { RequestWithAdmin } from '../common/request-with-admin';
import type { CreateProductDto, CreateVariantDto } from './dto/create-product.dto';
import { AdminCatalogController } from './admin-catalog.controller';

function requestAs(role: AdminRole): RequestWithAdmin {
  return { admin: { userId: '00000000-0000-4000-8000-000000000001', role } } as RequestWithAdmin;
}

describe('admin initial-price permissions', () => {
  it('does not let a catalog editor bypass price-manager access through product creation', async () => {
    const catalog = { createProduct: vi.fn().mockResolvedValue({ id: 'product-id' }) };
    const controller = new AdminCatalogController(catalog as never, {} as never);
    const editor = requestAs(AdminRole.CATALOG_EDITOR);

    await expect(controller.createProduct({ variants: [{ priceToman: '68900000' }] } as CreateProductDto, editor))
      .rejects.toBeInstanceOf(ForbiddenException);
    expect(catalog.createProduct).not.toHaveBeenCalled();

    await expect(controller.createProduct({ variants: [{ sku: 'DEMO-NEW-001' }] } as CreateProductDto, editor))
      .resolves.toEqual({ id: 'product-id' });
    await expect(controller.createProduct({ variants: [{ priceToman: '68900000' }] } as CreateProductDto, requestAs(AdminRole.STORE_ADMIN)))
      .resolves.toEqual({ id: 'product-id' });
    expect(catalog.createProduct).toHaveBeenCalledTimes(2);
  });

  it('does not let an editor set price while adding a variant; store admins may do so', async () => {
    const catalog = { addVariant: vi.fn().mockResolvedValue({ id: 'product-id' }) };
    const controller = new AdminCatalogController(catalog as never, {} as never);

    await expect(controller.addVariant('product-id', { sku: 'DEMO-NEW-002', priceToman: '68900000' } as CreateVariantDto, requestAs(AdminRole.CATALOG_EDITOR)))
      .rejects.toBeInstanceOf(ForbiddenException);
    expect(catalog.addVariant).not.toHaveBeenCalled();

    await expect(controller.addVariant('product-id', { sku: 'DEMO-NEW-002' } as CreateVariantDto, requestAs(AdminRole.CATALOG_EDITOR)))
      .resolves.toEqual({ id: 'product-id' });
    await expect(controller.addVariant('product-id', { sku: 'DEMO-NEW-003', priceToman: '68900000' } as CreateVariantDto, requestAs(AdminRole.STORE_ADMIN)))
      .resolves.toEqual({ id: 'product-id' });
    expect(catalog.addVariant).toHaveBeenCalledTimes(2);
  });
});
