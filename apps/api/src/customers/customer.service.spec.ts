import { BadRequestException, ConflictException, ForbiddenException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CustomerOrderStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { CustomerGuard } from './customer.guard';
import { CustomerCsrfGuard } from './customer-csrf.guard';
import { CustomerService } from './customer.service';
import { CustomerController } from './customer.controller';

const uuid = '10000000-0000-4000-8000-000000000001';

describe('customer account security', () => {
  it('admin cancellation only accepts pending orders and records a manager audit without bypassing reservations', async () => {
    const confirmedTx = { $queryRaw: vi.fn().mockResolvedValue([{ id: uuid, status: CustomerOrderStatus.CONFIRMED, reservationReleasedAt: null }]) };
    const denied = new CustomerService({ $transaction: vi.fn((work: (tx: any) => unknown) => work(confirmedTx)) } as never);
    await expect(denied.adminCancelOrder('admin-1', uuid, 'موجودی کافی نیست')).rejects.toBeInstanceOf(ConflictException);

    const tx = {
      $queryRaw: vi.fn().mockResolvedValueOnce([{ id: uuid, status: CustomerOrderStatus.PENDING, reservationReleasedAt: null }]).mockResolvedValueOnce([{ variantId: 'variant-1', onHand: 8, reserved: 0, quarantined: 0, damaged: 0, safetyStock: 0 }]),
      customerOrder: { findUnique: vi.fn().mockResolvedValue({ id: uuid, status: CustomerOrderStatus.PENDING, orderNumber: 'ORD-1', items: [{ variantId: 'variant-1', quantity: 2 }] }), updateMany: vi.fn().mockResolvedValue({ count: 1 }), findUniqueOrThrow: vi.fn().mockResolvedValue({ id: uuid, items: [], totalRial: 0n }) },
      customerOrderEvent: { create: vi.fn() }, inventoryLedger: { create: vi.fn() }, auditEvent: { create: vi.fn() },
    };
    const service = new CustomerService({ $transaction: vi.fn((work: (client: any) => unknown) => work(tx)) } as never);
    await service.adminCancelOrder('admin-1', uuid, 'موجودی کافی نیست');
    expect(tx.customerOrder.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: uuid, status: CustomerOrderStatus.PENDING, reservationReleasedAt: null }, data: expect.objectContaining({ status: CustomerOrderStatus.CANCELLED }) }));
    expect(tx.customerOrderEvent.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ eventType: 'ADMIN_CANCELLED', toStatus: 'CANCELLED' }) }));
    expect(tx.inventoryLedger.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ eventType: 'ORDER_RELEASE', reservedBefore: 2, reservedAfter: 0, reference: 'order:ORD-1' }) }));
    expect(tx.auditEvent.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ actorId: 'admin-1', action: 'ORDER_ADMIN_CANCELLED' }) }));
  });
  it('configures login and registration throttles to five requests per minute', () => {
    const limitKey = 'THROTTLER:LIMITdefault';
    const ttlKey = 'THROTTLER:TTLdefault';
    expect(Reflect.getMetadata(limitKey, CustomerController.prototype.register)).toBe(5);
    expect(Reflect.getMetadata(ttlKey, CustomerController.prototype.register)).toBe(60_000);
    expect(Reflect.getMetadata(limitKey, CustomerController.prototype.login)).toBe(5);
    expect(Reflect.getMetadata(ttlKey, CustomerController.prototype.login)).toBe(60_000);
  });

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

  it('changes password and revokes all sessions in one database transaction', async () => {
    const passwordHash = await bcrypt.hash('old-test-password', 4);
    const customerUpdate = vi.fn().mockResolvedValue({});
    const revokeSessions = vi.fn().mockResolvedValue({ count: 2 });
    const tx = { customer: { update: customerUpdate }, customerSession: { updateMany: revokeSessions } };
    const transaction = vi.fn((work: (client: typeof tx) => Promise<unknown>) => work(tx));
    const service = new CustomerService({ customer: { findUniqueOrThrow: vi.fn().mockResolvedValue({ id: 'cust-test', passwordHash }) }, $transaction: transaction } as never);
    await service.changePassword('cust-test', 'old-test-password', 'new-test-password');
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(customerUpdate).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'cust-test' } }));
    expect(await bcrypt.compare('new-test-password', customerUpdate.mock.calls[0][0].data.passwordHash)).toBe(true);
    expect(revokeSessions).toHaveBeenCalledWith(expect.objectContaining({ where: { customerId: 'cust-test', revokedAt: null } }));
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

describe('checkout validation and idempotency', () => {
  const customerId = 'customer-a';
  const addressId = '30000000-0000-4000-8000-000000000001';
  const cartItems = [
    { variantId: '20000000-0000-4000-8000-000000000001', quantity: 2 },
    { variantId: '20000000-0000-4000-8000-000000000002', quantity: 1 },
  ];
  const address = { id: addressId, customerId, title: 'home', recipientName: 'test', phone: '000', province: 'x', city: 'y', address: 'z', postalCode: '000' };
  const products = cartItems.map((item, index) => ({
    id: item.variantId, productId: `40000000-0000-4000-8000-00000000000${index + 1}`, label: `variant-${index + 1}`,
    priceRial: BigInt((index + 1) * 100), priceCurrencyCode: 'IRR', priceValidUntil: null, isActive: true,
    product: { id: `40000000-0000-4000-8000-00000000000${index + 1}`, title: `item-${index + 1}` }, specifications: [],
  }));

  function checkoutHarness(options: { expectedTotal?: string; balanceShort?: boolean; existing?: object } = {}) {
    const tx = {
      customerOrder: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockImplementation(({ data }: { data: Record<string, any> }) => ({
          id: uuid, orderNumber: data.orderNumber, customerId, status: CustomerOrderStatus.PENDING,
          totalRial: data.totalRial, items: data.items.create, events: [],
        })),
      },
      $queryRaw: vi.fn().mockResolvedValueOnce([{ id: 'cart-1' }]).mockImplementation(async (strings: TemplateStringsArray) => {
        if (strings.join('').includes('UPDATE "InventoryBalance"')) {
          if (options.balanceShort) return [];
          return [{ variantId: products[0].id, onHand: 10, reserved: 1, quarantined: 0, damaged: 0, safetyStock: 0 }];
        }
        return [];
      }),
      customerCart: { findUnique: vi.fn().mockResolvedValue({ id: 'cart-1', items: cartItems.map((item) => ({ ...item, variant: {} })) }) },
      productVariant: { findFirst: vi.fn().mockImplementation(({ where }: { where: { id: string } }) => Promise.resolve(products.find((p) => p.id === where.id))) },
      inventoryLedger: { create: vi.fn() },
      customerCartItem: { deleteMany: vi.fn() },
    };
    tx.customerCart.findUnique.mockResolvedValue({
      id: 'cart-1', items: cartItems.map((item) => ({ ...item, variant: products.find((p) => p.id === item.variantId) })),
    });
    const order = options.existing ?? null;
    const prisma = {
      customerOrder: { findUnique: vi.fn().mockResolvedValue(order) },
      customerAddress: { findFirst: vi.fn().mockResolvedValue(address) },
      $transaction: vi.fn((callback: (client: unknown) => Promise<unknown>) => callback(tx)),
    };
    return { service: new CustomerService(prisma as never), tx, prisma };
  }

  it('rejects checkout when current catalog prices differ from the amount the customer confirmed', async () => {
    const { service, tx } = checkoutHarness();
    await expect(service.checkout(customerId, { addressId, idempotencyKey: 'drift-1', expectedTotalRial: '1' })).rejects.toBeInstanceOf(ConflictException);
    expect(tx.inventoryLedger.create).not.toHaveBeenCalled();
    expect(tx.customerOrder.create).not.toHaveBeenCalled();
  });

  it('rejects when stock is reduced before checkout and leaves no order or ledger entries', async () => {
    const { service, tx } = checkoutHarness({ balanceShort: true });
    await expect(service.checkout(customerId, { addressId, idempotencyKey: 'stock-1', expectedTotalRial: '400' })).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.customerOrder.create).not.toHaveBeenCalled();
    expect(tx.inventoryLedger.create).not.toHaveBeenCalled();
  });

  it('reuses an existing order for repeated idempotency key requests without reserving again', async () => {
    const existing = { id: uuid, orderNumber: 'M7-EXISTING', status: CustomerOrderStatus.PENDING, totalRial: 400n, items: [], events: [] };
    const { service, prisma } = checkoutHarness({ existing });
    const result = await service.checkout(customerId, { addressId, idempotencyKey: 'same-key', expectedTotalRial: '400' });
    expect(result.orderNumber).toBe('M7-EXISTING');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('snapshots multi-item quantities and exact bigint total and records one reserve event per item', async () => {
    const { service, tx } = checkoutHarness();
    const result = await service.checkout(customerId, { addressId, idempotencyKey: 'multi-1', expectedTotalRial: '400' });
    expect(result.totalRial).toBe('400');
    expect(result.items).toHaveLength(2);
    expect(result.items.map((line: { lineTotalRial: string }) => line.lineTotalRial)).toEqual(['200', '200']);
    expect(tx.inventoryLedger.create).toHaveBeenCalledTimes(2);
    expect(tx.customerOrder.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({
      events: { create: expect.objectContaining({ eventType: 'RESERVATION_CREATED', toStatus: 'PENDING' }) },
    }) }));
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
