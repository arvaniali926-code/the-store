import { ConflictException, ForbiddenException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CustomerOrderStatus } from '@prisma/client';
import { CustomerGuard } from './customer.guard';
import { CustomerCsrfGuard } from './customer-csrf.guard';
import { CustomerService } from './customer.service';

const uuid = '10000000-0000-4000-8000-000000000001';

describe('customer account security', () => {
  it('stores only a bcrypt password hash on registration', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'cust-1', email: 'a@example.test' });
    const prisma = { customer: { findUnique: vi.fn().mockResolvedValue(null), create } };
    const service = new CustomerService(prisma as never);
    await service.register({ email: ' A@Example.Test ', password: 'correct-horse-battery', fullName: 'آزمایش' });
    const stored = create.mock.calls[0][0].data.passwordHash;
    expect(stored).not.toBe('correct-horse-battery');
    expect(stored).toMatch(/^\$2[aby]\$12\$/);
    expect(create.mock.calls[0][0].data.email).toBe('a@example.test');
  });

  it('rejects duplicate account email before writing', async () => {
    const create = vi.fn();
    const service = new CustomerService({ customer: { findUnique: vi.fn().mockResolvedValue({ id: 'existing' }), create } } as never);
    await expect(service.register({ email: 'a@example.test', password: 'correct-horse-battery', fullName: 'آزمایش' })).rejects.toBeInstanceOf(ConflictException);
    expect(create).not.toHaveBeenCalled();
  });

  it('does not update an address unless it belongs to the supplied customer', async () => {
    const tx = { customerAddress: { updateMany: vi.fn(), update: vi.fn(), create: vi.fn(), count: vi.fn() } };
    const prisma = { customerAddress: { findFirst: vi.fn().mockResolvedValue(null) }, $transaction: vi.fn() };
    const service = new CustomerService(prisma as never);
    await expect(service.saveAddress('customer-a', { title: 'خانه', recipientName: 'الف', phone: '09123456789', province: 'تهران', city: 'تهران', address: 'نشانی آزمایشی', postalCode: '1234567890' }, uuid)).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.customerAddress.findFirst).toHaveBeenCalledWith({ where: { id: uuid, customerId: 'customer-a' } });
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(tx.customerAddress.update).not.toHaveBeenCalled();
  });

  it('scopes order detail and wishlist queries to the requesting customer', async () => {
    const prisma = {
      customerOrder: { findFirst: vi.fn().mockResolvedValue(null) },
      customerWishlist: { findMany: vi.fn().mockResolvedValue([]) },
    };
    const service = new CustomerService(prisma as never);
    await expect(service.order('customer-a', uuid)).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.customerOrder.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: uuid, customerId: 'customer-a' } }));
    await service.wishlist('customer-b');
    expect(prisma.customerWishlist.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ customerId: 'customer-b' }) }));
  });

  it('keeps account carts isolated by customer id', async () => {
    const prisma = { customerCart: { findUnique: vi.fn().mockResolvedValue(null) } };
    const service = new CustomerService(prisma as never);
    const result = await service.cart('customer-b');
    expect(result.items).toEqual([]);
    expect(prisma.customerCart.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { customerId: 'customer-b' } }));
  });

  it('rejects an expired session and unsafe requests with a mismatched CSRF token', async () => {
    const request = { cookies: { store_customer_session: 'x'.repeat(64) } };
    const context = { switchToHttp: () => ({ getRequest: () => request }) } as never;
    const guard = new CustomerGuard({ customerSession: { findUnique: vi.fn().mockResolvedValue({ revokedAt: null, expiresAt: new Date(Date.now() - 1000), customer: {} }) } } as never);
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException);
    const csrfRequest = { method: 'POST', cookies: { store_customer_csrf: 'a'.repeat(64) }, get: () => 'b'.repeat(64), customer: { csrfTokenHash: '0'.repeat(64) } };
    const csrfContext = { switchToHttp: () => ({ getRequest: () => csrfRequest }) } as never;
    expect(() => new CustomerCsrfGuard().canActivate(csrfContext)).toThrow(ForbiddenException);
  });
});

describe('order reservation lifecycle', () => {
  function cancellationHarness(lock: object) {
    const order = {
      id: uuid, orderNumber: 'M7-TEST', customerId: 'customer-a', status: CustomerOrderStatus.PENDING,
      reservationReleasedAt: null, totalRial: 100n, items: [{ id: 'line-1', variantId: '20000000-0000-4000-8000-000000000001', quantity: 1, unitPriceRial: 100n, lineTotalRial: 100n }], events: [],
    };
    const tx = {
      $queryRaw: vi.fn().mockResolvedValueOnce([lock]).mockResolvedValueOnce([{ variantId: order.items[0].variantId, onHand: 5, reserved: 0, quarantined: 0, damaged: 0, safetyStock: 0 }]),
      customerOrder: {
        findUnique: vi.fn().mockResolvedValue(order),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        findUniqueOrThrow: vi.fn().mockResolvedValue({ ...order, status: CustomerOrderStatus.CANCELLED, reservationReleasedAt: new Date(), events: [{ id: 'event-1', eventType: 'CUSTOMER_CANCELLED' }] }),
      },
      inventoryLedger: { create: vi.fn() },
      customerOrderEvent: { create: vi.fn() },
    };
    const prisma = { $transaction: vi.fn((callback: (client: unknown) => Promise<unknown>) => callback(tx)), customerOrder: { findMany: vi.fn() } };
    return { service: new CustomerService(prisma as never), tx, prisma };
  }

  it('releases exactly the matching reservation, logs ledger buckets and is idempotent on repeat cancel', async () => {
    const { service, tx } = cancellationHarness({ id: uuid, status: CustomerOrderStatus.PENDING, reservationExpiresAt: new Date(Date.now() + 60_000), reservationReleasedAt: null });
    const result = await service.cancelOrder('customer-a', uuid);
    expect(result.status).toBe(CustomerOrderStatus.CANCELLED);
    expect(tx.inventoryLedger.create).toHaveBeenCalledWith({ data: expect.objectContaining({
      variantId: '20000000-0000-4000-8000-000000000001', eventType: 'ORDER_RELEASE', reservedBefore: 1, reservedAfter: 0, reference: 'order:M7-TEST',
    }) });
    expect(tx.customerOrderEvent.create).toHaveBeenCalledWith({ data: expect.objectContaining({ eventType: 'CUSTOMER_CANCELLED', fromStatus: 'PENDING', toStatus: 'CANCELLED', actorCustomerId: 'customer-a' }) });
  });

  it('returns a previously cancelled order without writing a second release ledger event', async () => {
    const cancelled = { id: uuid, orderNumber: 'M7-TEST', customerId: 'customer-a', status: CustomerOrderStatus.CANCELLED, reservationReleasedAt: new Date(), totalRial: 100n, items: [], events: [] };
    const tx = { $queryRaw: vi.fn().mockResolvedValue([{ id: uuid, status: CustomerOrderStatus.CANCELLED, reservationExpiresAt: new Date(), reservationReleasedAt: cancelled.reservationReleasedAt }]), customerOrder: { findUnique: vi.fn().mockResolvedValue(cancelled) }, inventoryLedger: { create: vi.fn() } };
    const service = new CustomerService({ $transaction: vi.fn((callback: (client: unknown) => Promise<unknown>) => callback(tx)) } as never);
    const result = await service.cancelOrder('customer-a', uuid);
    expect(result.status).toBe(CustomerOrderStatus.CANCELLED);
    expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
    expect(tx.inventoryLedger.create).not.toHaveBeenCalled();
  });

  it('does not release stock for an order not owned by the caller', async () => {
    const tx = { $queryRaw: vi.fn().mockResolvedValue([]), inventoryLedger: { create: vi.fn() } };
    const service = new CustomerService({ $transaction: vi.fn((callback: (client: unknown) => Promise<unknown>) => callback(tx)) } as never);
    await expect(service.cancelOrder('customer-b', uuid)).rejects.toBeInstanceOf(NotFoundException);
    expect(tx.$queryRaw.mock.calls[0][0].join('')).toContain('"customerId"');
    expect(tx.inventoryLedger.create).not.toHaveBeenCalled();
  });

  it('releases expired reservations in a transaction with a matching ledger event', async () => {
    const now = new Date();
    const { service, tx, prisma } = cancellationHarness({ id: uuid, status: CustomerOrderStatus.PENDING, reservationExpiresAt: new Date(now.getTime() - 1000), reservationReleasedAt: null });
    prisma.customerOrder.findMany.mockResolvedValue([{ id: uuid }]);
    const result = await service.releaseExpiredReservations(now);
    expect(result).toEqual({ scanned: 1, released: 1 });
    expect(tx.customerOrderEvent.create).toHaveBeenCalledWith({ data: expect.objectContaining({ eventType: 'RESERVATION_EXPIRED', actorCustomerId: null, toStatus: 'CANCELLED' }) });
    expect(tx.inventoryLedger.create).toHaveBeenCalledWith({ data: expect.objectContaining({ eventType: 'ORDER_RELEASE' }) });
  });

  it('retries a serializable transaction conflict instead of losing the cancellation', async () => {
    const tx = { $queryRaw: vi.fn().mockResolvedValue([]) };
    const conflict = Object.assign(new Error('serialization retry'), { code: 'P2034' });
    const transaction = vi.fn().mockRejectedValueOnce(conflict).mockImplementationOnce((callback: (client: unknown) => Promise<unknown>) => callback(tx));
    const service = new CustomerService({ $transaction: transaction } as never);
    await expect(service.cancelOrder('customer-a', uuid)).rejects.toBeInstanceOf(NotFoundException);
    expect(transaction).toHaveBeenCalledTimes(2);
  });

  it('retries no work when no reservation has expired', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const service = new CustomerService({ customerOrder: { findMany } } as never);
    await expect(service.releaseExpiredReservations()).resolves.toEqual({ scanned: 0, released: 0 });
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ status: 'PENDING', reservationReleasedAt: null }) }));
  });
});
