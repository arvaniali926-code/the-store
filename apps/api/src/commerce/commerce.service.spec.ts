import { AdminRole, AfterSalesStatus, AfterSalesType, PaymentStatus, ShippingStatus } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { CommerceService } from './commerce.service';
import { AdminCommerceController, CustomerCommerceController } from './commerce.controller';
import { REQUIRED_ROLES_KEY } from '../common/roles.decorator';

const cust = '10000000-0000-4000-8000-000000000001';
const orderId = '20000000-0000-4000-8000-000000000001';
const paymentId = '30000000-0000-4000-8000-000000000001';
const shipmentId = '40000000-0000-4000-8000-000000000001';
const caseId = '50000000-0000-4000-8000-000000000001';
const activeOrder = { id: orderId, customerId: cust, status: 'PENDING', reservationReleasedAt: null, reservationExpiresAt: new Date(Date.now() + 60_000), totalRial: 1234567890123n, currencyCode: 'IRR' };

describe('commerce API access metadata', () => {
  it('uses per-operation role boundaries and customer guards on customer routes', () => {
    expect(Reflect.getMetadata(REQUIRED_ROLES_KEY, AdminCommerceController.prototype.refund)).toEqual([AdminRole.OWNER, AdminRole.STORE_ADMIN, AdminRole.FINANCE_MANAGER]);
    expect(Reflect.getMetadata(REQUIRED_ROLES_KEY, AdminCommerceController.prototype.updateCase)).toContain(AdminRole.SUPPORT_AGENT);
    expect(Reflect.getMetadata('__guards__', AdminCommerceController)).toHaveLength(3);
    expect(Reflect.getMetadata('__guards__', CustomerCommerceController)).toHaveLength(2);
  });
});

describe('payment simulator and refunds', () => {
  it('filters and paginates shipment administration while minimizing customer address data', async () => {
    const findMany = vi.fn().mockResolvedValue([]), count = vi.fn().mockResolvedValue(0);
    const service = new CommerceService({ shipment: { findMany, count } } as never);
    const result = await service.shipments({ q: 'ORD-42', status: ShippingStatus.IN_TRANSIT, page: 2, pageSize: 10 });
    expect(findMany.mock.calls[0][0]).toMatchObject({ where: { status: ShippingStatus.IN_TRANSIT, OR: expect.arrayContaining([{ order: { orderNumber: { contains: 'ORD-42', mode: 'insensitive' } } }]) }, skip: 10, take: 10 });
    expect(findMany.mock.calls[0][0].select).not.toHaveProperty('recipientSnapshot');
    expect(result.pagination).toEqual({ page: 2, pageSize: 10, total: 0, totalPages: 0 });
  });

  it('filters and paginates support cases without returning unnecessary authentication records', async () => {
    const findMany = vi.fn().mockResolvedValue([]), count = vi.fn().mockResolvedValue(0);
    const service = new CommerceService({ afterSalesCase: { findMany, count } } as never);
    const result = await service.adminCases({ q: 'order-7', status: AfterSalesStatus.OPEN, type: AfterSalesType.RETURN, page: 2, pageSize: 10 });
    expect(findMany.mock.calls[0][0]).toMatchObject({ where: { status: AfterSalesStatus.OPEN, type: AfterSalesType.RETURN, OR: expect.arrayContaining([{ order: { orderNumber: { contains: 'order-7', mode: 'insensitive' } } }]) }, skip: 10, take: 10 });
    expect(findMany.mock.calls[0][0].select).not.toHaveProperty('idempotencyKey');
    expect(result.pagination).toEqual({ page: 2, pageSize: 10, total: 0, totalPages: 0 });
  });
  function simulatorHarness(outcome: 'SUCCESS' | 'FAILURE' | 'CANCEL' = 'SUCCESS') {
    const payment: any = { id: paymentId, orderId, customerId: cust, status: PaymentStatus.PROCESSING as PaymentStatus, amountMinor: activeOrder.totalRial, currencyCode: 'IRR', refundedMinor: 0n, events: [] as any[] };
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([{ id: paymentId }]),
      payment: {
        create: vi.fn().mockResolvedValue({ ...payment }),
        findUnique: vi.fn().mockImplementation(async () => payment),
        update: vi.fn().mockImplementation(async ({ data }: any) => { Object.assign(payment, data); return payment; }),
        findUniqueOrThrow: vi.fn().mockImplementation(async () => payment),
      },
      customerOrder: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      customerOrderEvent: { create: vi.fn() },
      auditEvent: { create: vi.fn() },
    };
    tx.payment.update.mockImplementation(async ({ data }: any) => {
      const scalarData = { ...data };
      delete scalarData.events;
      Object.assign(payment, { ...scalarData, ...(data.refundedMinor?.increment ? { refundedMinor: payment.refundedMinor + data.refundedMinor.increment } : {}) });
      if (data.events?.create) payment.events.push(data.events.create);
      return payment;
    });
    const prisma = {
      payment: { findUnique: vi.fn().mockResolvedValue(null) },
      customerOrder: { findFirst: vi.fn().mockResolvedValue(activeOrder) },
      $transaction: vi.fn((cb: (client: unknown) => Promise<unknown>) => cb(tx)),
    };
    return { service: new CommerceService(prisma as never), prisma, tx, payment, outcome };
  }

  it('simulates success from server-side order amount and confirms order transactionally', async () => {
    const h = simulatorHarness();
    const result = await h.service.simulatePayment(cust, orderId, 'pay-attempt-001', 'SUCCESS');
    expect(h.tx.payment.create.mock.calls[0][0].data.amountMinor).toBe(activeOrder.totalRial);
    expect(h.tx.payment.create.mock.calls[0][0].data).not.toHaveProperty('amount');
    expect(result.id).toBe(paymentId);
    expect(h.tx.customerOrder.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ status: 'PENDING' }), data: { status: 'CONFIRMED' } }));
    expect(h.tx.customerOrderEvent.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ eventType: 'PAYMENT_CONFIRMED', toStatus: 'CONFIRMED' }) }));
  });

  it.each([['FAILURE', PaymentStatus.FAILED], ['CANCEL', PaymentStatus.CANCELLED]] as const)('records simulated %s without confirming the order', async (outcome, expected) => {
    const h = simulatorHarness(outcome);
    const result = await h.service.simulatePayment(cust, orderId, `key-${outcome.toLowerCase()}-001`, outcome);
    expect(result.status).toBe(expected);
    expect(h.tx.customerOrder.updateMany).not.toHaveBeenCalled();
  });

  it('returns the same attempt for duplicate idempotency key and rejects key reuse across orders', async () => {
    const prior = { id: paymentId, orderId, events: [] };
    const h = simulatorHarness();
    h.prisma.payment.findUnique.mockResolvedValue(prior);
    await expect(h.service.simulatePayment(cust, orderId, 'same-key-0001', 'SUCCESS')).resolves.toEqual(prior);
    expect(h.prisma.$transaction).not.toHaveBeenCalled();
    await expect(h.service.simulatePayment(cust, 'another-order', 'same-key-0001', 'SUCCESS')).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects payment when the order is already expired/cancelled', async () => {
    const h = simulatorHarness();
    h.prisma.customerOrder.findFirst.mockResolvedValue({ ...activeOrder, status: 'CANCELLED' });
    await expect(h.service.simulatePayment(cust, orderId, 'expired-key-001', 'SUCCESS')).rejects.toBeInstanceOf(ConflictException);
    expect(h.prisma.$transaction).not.toHaveBeenCalled();
  });

  it('supports partial then full simulated refund and audits amounts without card data', async () => {
    const h = simulatorHarness();
    h.payment.status = PaymentStatus.SUCCEEDED;
    h.payment.events = [];
    await h.service.refund(paymentId, 234n, 'refund-part-001', 'admin-1');
    expect(h.payment.status).toBe(PaymentStatus.PARTIALLY_REFUNDED);
    await h.service.refund(paymentId, activeOrder.totalRial - 234n, 'refund-rest-001', 'admin-1');
    expect(h.payment.status).toBe(PaymentStatus.REFUNDED);
    expect(h.tx.auditEvent.create).toHaveBeenCalledTimes(2);
    expect(h.tx.auditEvent.create.mock.calls[0][0].data.afterData).toEqual({ amountMinor: '234', simulated: true });
    expect(JSON.stringify(h.tx.auditEvent.create.mock.calls[0][0].data)).not.toMatch(/card|pan|cvv/i);
  });

  it('rejects refunds above the remaining amount', async () => {
    const h = simulatorHarness();
    h.payment.status = PaymentStatus.SUCCEEDED;
    await expect(h.service.refund(paymentId, activeOrder.totalRial + 1n, 'refund-over-001', 'admin-1')).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('shipping and after-sales rules', () => {
  it('rejects invalid shipment transitions and requires a tracking code before shipping', async () => {
    const shipment: any = { id: shipmentId, status: ShippingStatus.NOT_SHIPPED as ShippingStatus, events: [] };
    const tx = { shipment: { findUnique: vi.fn().mockResolvedValue(shipment), updateMany: vi.fn().mockResolvedValue({ count: 1 }), findUniqueOrThrow: vi.fn().mockResolvedValue(shipment) }, shipmentEvent: { create: vi.fn() }, auditEvent: { create: vi.fn() } };
    const service = new CommerceService({ $transaction: vi.fn((cb: (client: unknown) => Promise<unknown>) => cb(tx)) } as never);
    await expect(service.transitionShipment('admin-1', shipmentId, ShippingStatus.DELIVERED)).rejects.toBeInstanceOf(ConflictException);
    await expect(service.transitionShipment('admin-1', shipmentId, ShippingStatus.PREPARING)).resolves.toBeDefined();
    shipment.status = ShippingStatus.READY_FOR_PICKUP;
    await expect(service.transitionShipment('admin-1', shipmentId, ShippingStatus.SHIPPED)).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.shipment.updateMany).toHaveBeenCalledTimes(1);
  });

  it('creates multiple shipment-capable packages from order snapshots and audits them', async () => {
    const method = { id: 'method-1', code: 'LOCAL', carrierLabel: 'Local demo', feeMinor: 1200n, currencyCode: 'IRR', isActive: true };
    const order = { ...activeOrder, status: 'CONFIRMED', addressSnapshot: { recipientName: 'Synthetic', city: 'Example' }, address: {} };
    const tx = {
      shipment: { create: vi.fn().mockResolvedValue({ id: shipmentId, orderId, feeMinor: method.feeMinor }) },
      auditEvent: { create: vi.fn() },
    };
    const prisma = {
      shipment: { findUnique: vi.fn().mockResolvedValue(null) },
      customerOrder: { findUnique: vi.fn().mockResolvedValue(order) },
      shippingMethod: { findUnique: vi.fn().mockResolvedValue(method) },
      $transaction: vi.fn((cb: (client: unknown) => Promise<unknown>) => cb(tx)),
    };
    const service = new CommerceService(prisma as never);
    const created = await service.createShipment('admin-1', { orderId, methodId: method.id, idempotencyKey: 'shipment-0001' });
    expect(created.feeMinor).toBe('1200');
    expect(tx.shipment.create.mock.calls[0][0].data.recipientSnapshot).toEqual(order.addressSnapshot);
    expect(tx.auditEvent.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ action: 'SHIPMENT_CREATED' }) }));
  });

  it('limits shipment tracking lookup to the authenticated customer order', async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    const findMany = vi.fn();
    const service = new CommerceService({ customerOrder: { findFirst }, shipment: { findMany } } as never);
    await expect(service.customerShipments('customer-b', orderId)).rejects.toBeInstanceOf(NotFoundException);
    expect(findFirst).toHaveBeenCalledWith({ where: { id: orderId, customerId: 'customer-b' }, select: { id: true } });
    expect(findMany).not.toHaveBeenCalled();
  });

  it('scopes after-sales creation to owned orders and stores initial activity', async () => {
    const prisma = {
      afterSalesCase: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn().mockResolvedValue({ id: caseId }) },
      customerOrder: { findFirst: vi.fn().mockResolvedValue({ id: orderId }) },
      $transaction: vi.fn(),
    };
    const service = new CommerceService(prisma as never);
    await service.openCase(cust, { orderId, type: AfterSalesType.RETURN, reason: 'Damaged', description: 'Synthetic test report', idempotencyKey: 'after-sales-001' });
    expect(prisma.customerOrder.findFirst).toHaveBeenCalledWith({ where: { id: orderId, customerId: cust }, select: { id: true } });
    expect(prisma.afterSalesCase.create.mock.calls[0][0].data.activities.create.toStatus).toBe(AfterSalesStatus.OPEN);
  });

  it('approves an after-sales case with an internal audited note', async () => {
    const item = { id: caseId, status: AfterSalesStatus.UNDER_REVIEW };
    const tx = {
      afterSalesCase: { findUnique: vi.fn().mockResolvedValue(item), updateMany: vi.fn().mockResolvedValue({ count: 1 }), findUniqueOrThrow: vi.fn().mockResolvedValue({ ...item, status: AfterSalesStatus.APPROVED }) },
      afterSalesActivity: { create: vi.fn() },
      auditEvent: { create: vi.fn() },
    };
    const service = new CommerceService({ $transaction: vi.fn((cb: (client: unknown) => Promise<unknown>) => cb(tx)) } as never);
    const result = await service.updateCase('admin-1', caseId, AfterSalesStatus.APPROVED, 'Accepted for review', true);
    expect(result.status).toBe(AfterSalesStatus.APPROVED);
    expect(tx.afterSalesActivity.create.mock.calls[0][0].data.internal).toBe(true);
    expect(tx.auditEvent.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ action: 'AFTER_SALES_UPDATED', afterData: { status: AfterSalesStatus.APPROVED, internal: true } }) }));
  });

  it('rejects an invalid after-sales status transition', async () => {
    const tx = { afterSalesCase: { findUnique: vi.fn().mockResolvedValue({ id: caseId, status: AfterSalesStatus.CLOSED }), updateMany: vi.fn() }, afterSalesActivity: { create: vi.fn() } }; 
    const prisma = { $transaction: vi.fn((cb: (client: unknown) => Promise<unknown>) => cb(tx)) };
    const service = new CommerceService(prisma as never);
    await expect(service.updateCase('admin-1', caseId, AfterSalesStatus.APPROVED, 'Reviewed')).rejects.toBeInstanceOf(ConflictException);
    expect(tx.afterSalesCase.updateMany).not.toHaveBeenCalled();
  });
});
