import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service';
import { SupplierService } from './supplier.service';

const actorId = '90000000-0000-4000-8000-000000000001';
const offerId = '80000000-0000-4000-8000-000000000001';
const supplierId = '70000000-0000-4000-8000-000000000001';

function makeCostService(previousAmount: string, previousCurrencyCode = 'IRR') {
  const createdAt = new Date('2026-12-18T12:00:00.000Z');
  const historyCreate = vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({ id: 'cost-version-id', ...data, createdAt }));
  const offerUpdate = vi.fn().mockResolvedValue({});
  const queryRaw = vi.fn().mockResolvedValue([{ id: offerId }]);
  const auditCreate = vi.fn().mockResolvedValue({});
  const tx = {
    $queryRaw: queryRaw,
    supplierOffer: { findFirst: vi.fn().mockResolvedValue({
      id: offerId, supplierId, purchaseAmount: new Prisma.Decimal(previousAmount), purchaseCurrencyCode: previousCurrencyCode,
      supplier: { status: 'ACTIVE' },
    }), update: offerUpdate },
    supplierCostHistory: { create: historyCreate },
    auditEvent: { create: auditCreate },
  };
  const prisma = { $transaction: vi.fn(async (callback: (transaction: unknown) => unknown) => callback(tx)) } as unknown as PrismaService;
  return { service: new SupplierService(prisma), tx, historyCreate, offerUpdate, auditCreate, queryRaw };
}

describe('supplier purchase-cost history', () => {
  it('appends exact decimal and currency before/after values without floating-point conversion', async () => {
    const { service, historyCreate, offerUpdate, queryRaw } = makeCostService('1234567890123456.00000001');
    const result = await service.changeCost(supplierId, offerId, {
      amount: '1234567890123456.12345678', currencyCode: 'EUR', source: 'manual-quote', reason: 'Synthetic cost review',
    }, actorId);

    expect((queryRaw.mock.calls[0]?.[0] as Prisma.Sql)?.sql).toContain('FOR UPDATE');
    expect(queryRaw.mock.calls[0]?.[0].values).toEqual([offerId, supplierId]);
    expect(historyCreate).toHaveBeenCalledWith({ data: expect.objectContaining({
      offerId,
      previousAmount: new Prisma.Decimal('1234567890123456.00000001'),
      previousCurrencyCode: 'IRR',
      newAmount: new Prisma.Decimal('1234567890123456.12345678'),
      newCurrencyCode: 'EUR',
      source: 'manual-quote',
      actorId,
      reason: 'Synthetic cost review',
    }) });
    expect(offerUpdate).toHaveBeenCalledWith({ where: { id: offerId }, data: expect.objectContaining({ purchaseAmount: new Prisma.Decimal('1234567890123456.12345678'), purchaseCurrencyCode: 'EUR' }) });
    expect(result.previousAmount).toBe('1234567890123456.00000001');
    expect(result.newAmount).toBe('1234567890123456.12345678');
    expect(JSON.stringify(result)).not.toContain('e+');
  });

  it('rejects an unchanged cost instead of creating a misleading duplicate version', async () => {
    const { service, historyCreate, offerUpdate } = makeCostService('18.25000000', 'USD');
    await expect(service.changeCost(supplierId, offerId, {
      amount: '18.25', currencyCode: 'USD', source: 'admin-entry', reason: 'Same amount',
    }, actorId)).rejects.toThrow(BadRequestException);
    expect(historyCreate).not.toHaveBeenCalled();
    expect(offerUpdate).not.toHaveBeenCalled();
  });

  it('requires a supplier offer scoped to the requested supplier before reading history', async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    const prisma = { supplierOffer: { findFirst } } as unknown as PrismaService;
    await expect(new SupplierService(prisma).listCostHistory(supplierId, offerId, 1, 25)).rejects.toThrow('Supplier offer not found');
    expect(findFirst).toHaveBeenCalledWith({ where: { id: offerId, supplierId }, select: { id: true } });
  });
});
