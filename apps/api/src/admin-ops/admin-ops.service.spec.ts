import { describe, expect, it, vi } from 'vitest';
import { AdminOpsService } from './admin-ops.service';

describe('AdminOpsService', () => {
  it('aggregates only persisted dashboard metrics and formats exact currency totals', async () => {
    const prisma: any = {
      customerOrder: { groupBy: vi.fn().mockImplementation(({ by }: { by: string[] }) => Promise.resolve(by.includes('currencyCode') ? [] : [{ status: 'CONFIRMED', _count: { _all: 2 } }])), count: vi.fn().mockResolvedValue(0), findMany: vi.fn().mockResolvedValue([{ createdAt: new Date(), totalRial: 120n, currencyCode: 'IRR' }, { createdAt: new Date(), totalRial: 30n, currencyCode: 'IRR' }]) },
      payment: { groupBy: vi.fn().mockImplementation(({ by, where }: { by: string[]; where?: Record<string, unknown> }) => Promise.resolve(by.includes('currencyCode') ? (where?.confirmedAt ? [{ currencyCode: 'IRR', _count: { _all: 2 }, _sum: { amountMinor: 90n } }, { currencyCode: 'USD', _count: { _all: 1 }, _sum: { amountMinor: 10n } }] : []) : [{ status: 'FAILED', _count: { _all: 1 }, _sum: { amountMinor: 500n } }])), findMany: vi.fn().mockResolvedValue([{ confirmedAt: new Date(), amountMinor: 120n, currencyCode: 'IRR', orderId: 'o1' }, { confirmedAt: new Date(), amountMinor: 30n, currencyCode: 'IRR', orderId: 'o2' }, { confirmedAt: new Date(), amountMinor: 50n, currencyCode: 'USD', orderId: 'o3' }]), aggregate: vi.fn().mockResolvedValue({ _sum: { refundedMinor: null }, _count: { _all: 0 } }) },
      refund: {},
      product: { groupBy: vi.fn().mockResolvedValue([]) },
      category: { findMany: vi.fn().mockResolvedValue([]) },
      inventoryBalance: { aggregate: vi.fn().mockResolvedValue({ _count: { _all: 0 }, _sum: { onHand: null, reserved: null, quarantined: null } }) },
      supplierStockSnapshot: { findMany: vi.fn().mockResolvedValue([]) },
      inventoryPolicy: { findUnique: vi.fn().mockResolvedValue(null) },
      shipment: { count: vi.fn().mockResolvedValue(0) },
      afterSalesCase: { count: vi.fn().mockResolvedValue(0) },
      auditEvent: { findMany: vi.fn().mockResolvedValue([]) },
      $queryRaw: vi.fn().mockResolvedValue([]),
    };
    prisma.payment.aggregate = vi.fn().mockResolvedValue({ _sum: { refundedMinor: null }, _count: { _all: 0 } });
    const result = await new AdminOpsService(prisma).dashboard(new Date('2026-01-01T00:00:00Z'), new Date('2026-01-31T23:59:59Z'));
    expect(result.confirmedSalesByCurrency).toEqual({ IRR: '150', USD: '50' });
    expect(result.orders).toEqual([{ status: 'CONFIRMED', count: 2 }]);
    expect(result.payments[0]).toMatchObject({ status: 'FAILED', amountMinor: '500' });
    expect(result.refunds).toEqual([]);
    expect(result.inventory).toEqual({ variants: 0, onHand: 0, reserved: 0, quarantined: 0 });
    expect(result.comparison?.confirmedSalesByCurrency).toEqual({ IRR: '90', USD: '10' });
  });

  it('returns honest empty dashboard metrics when the database contains no business rows', async () => {
    const empty = { findMany: vi.fn().mockResolvedValue([]) };
    const prisma: any = {
      customerOrder: { groupBy: vi.fn().mockResolvedValue([]), findMany: empty.findMany, count: vi.fn().mockResolvedValue(0) },
      payment: { groupBy: vi.fn().mockResolvedValue([]), findMany: empty.findMany },
      product: { groupBy: vi.fn().mockResolvedValue([]) },
      inventoryBalance: { aggregate: vi.fn().mockResolvedValue({ _count: { _all: 0 }, _sum: { onHand: null, reserved: null, quarantined: null } }) },
      supplierStockSnapshot: { findMany: empty.findMany }, inventoryPolicy: { findUnique: vi.fn().mockResolvedValue(null) },
      shipment: { count: vi.fn().mockResolvedValue(0) }, afterSalesCase: { count: vi.fn().mockResolvedValue(0) },
      auditEvent: { findMany: empty.findMany }, category: { findMany: empty.findMany }, $queryRaw: vi.fn().mockResolvedValue([]),
    };
    const result = await new AdminOpsService(prisma).dashboard(new Date('2026-02-01T00:00:00Z'), new Date('2026-02-07T23:59:59Z'));
    expect(result).toMatchObject({ orders: [], payments: [], refunds: [], products: [], confirmedSalesByCurrency: {}, comparison: null, categories: [], chart: [], activity: [], openAfterSales: 0, pendingShipments: 0 });
    expect(result.supplierStock.stale).toBeNull();
  });

  it('paginates orders and searches allowed order/customer fields', async () => {
    const findMany = vi.fn().mockResolvedValue([]), count = vi.fn().mockResolvedValue(0);
    const service = new AdminOpsService({ customerOrder: { findMany, count } } as any);
    const from = new Date('2026-01-01T00:00:00Z'), to = new Date('2026-01-31T23:59:59Z');
    const result = await service.orders('A-123', 'CONFIRMED' as any, 2, 10, { paymentStatus: 'FAILED' as any, shipmentStatus: 'IN_TRANSIT' as any, from, to });
    expect(findMany.mock.calls[0][0]).toMatchObject({ skip: 10, take: 10, where: { status: 'CONFIRMED', createdAt: { gte: from, lte: to }, payments: { some: { status: 'FAILED' } }, shipments: { some: { status: 'IN_TRANSIT' } }, OR: expect.arrayContaining([{ orderNumber: { contains: 'A-123', mode: 'insensitive' } }]) } });
    expect(result).toMatchObject({ page: 2, pageSize: 10, total: 0, pages: 0, items: [] });
  });

  it('provides complete paginated order history scoped to the requested customer', async () => {
    const findMany = vi.fn().mockResolvedValue([]), count = vi.fn().mockResolvedValue(31);
    const service = new AdminOpsService({ customer: { findUnique: vi.fn().mockResolvedValue({ id: 'customer-a' }) }, customerOrder: { findMany, count } } as any);
    const result = await service.customerOrders('customer-a', 2, 20);
    expect(findMany.mock.calls[0][0]).toMatchObject({ where: { customerId: 'customer-a' }, skip: 20, take: 20 });
    expect(result).toMatchObject({ page: 2, pageSize: 20, total: 31, pages: 2, items: [] });
  });

  it('does not select customer credentials or session records', async () => {
    const findMany = vi.fn().mockResolvedValue([]), count = vi.fn().mockResolvedValue(0);
    const service = new AdminOpsService({ customer: { findMany, count } } as any);
    await service.customers('', 1, 25);
    const selection = findMany.mock.calls[0][0].select;
    expect(selection).not.toHaveProperty('passwordHash');
    expect(selection).not.toHaveProperty('sessions');
    expect(selection.orders.select.payments.where.status).toBe('SUCCEEDED');
  });
});
