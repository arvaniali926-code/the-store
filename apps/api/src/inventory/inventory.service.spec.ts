import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service';
import { InventoryMovementDto, InventoryMovementType } from './inventory.dto';
import { AvailabilityService } from './availability.service';
import { InventoryService } from './inventory.service';

const variantId = '30000000-0000-4000-8000-000000000001';
const offerId = '80000000-0000-4000-8000-000000000001';
const actorId = '90000000-0000-4000-8000-000000000001';

function harness(initial: { onHand: number; reserved: number; quarantined: number; damaged: number; safetyStock: number }) {
  let state = { id: 'balance-id', variantId, ...initial, version: 0, updatedAt: new Date('2026-12-18T12:00:00.000Z') };
  const ledgerRows: unknown[] = [];
  const update = vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
    state = {
      ...state,
      onHand: data.onHand as number,
      reserved: data.reserved as number,
      quarantined: data.quarantined as number,
      damaged: data.damaged as number,
      safetyStock: data.safetyStock as number,
      version: state.version + 1,
      updatedAt: new Date('2026-12-18T12:01:00.000Z'),
    };
    return state;
  });
  const ledgerCreate = vi.fn(async ({ data }: { data: Record<string, unknown> }) => { const row = { id: `ledger-${ledgerRows.length + 1}`, ...data, createdAt: new Date() }; ledgerRows.push(row); return row; });
  const auditCreate = vi.fn().mockResolvedValue({});
  const tx = {
    productVariant: { findUnique: vi.fn().mockResolvedValue({ id: variantId, isActive: true }) },
    supplierOffer: { findFirst: vi.fn().mockResolvedValue({ id: offerId }) },
    inventoryBalance: {
      upsert: vi.fn().mockResolvedValue(state),
      findUnique: vi.fn(async () => state),
      update,
    },
    inventoryLedger: { create: ledgerCreate },
    auditEvent: { create: auditCreate },
    $queryRaw: vi.fn().mockResolvedValue([{ id: 'balance-id' }]),
  };
  const prisma = { $transaction: vi.fn(async (callback: (transaction: unknown) => unknown) => callback(tx)) } as unknown as PrismaService;
  const service = new InventoryService(prisma, {} as AvailabilityService);
  return { service, state: () => state, ledgerRows, update, ledgerCreate, auditCreate, tx, prisma };
}

function movement(eventType: InventoryMovementType, deltas: Partial<InventoryMovementDto> = {}): InventoryMovementDto {
  return { eventType, reason: 'Synthetic inventory test', reference: 'TEST-COUNT-01', ...deltas };
}

describe('inventory detail API projection', () => {
  it('returns JSON-safe variant fields without retail BigInt or supplier purchase costs', async () => {
    const findVariant = vi.fn().mockResolvedValue({
      id: variantId,
      sku: 'DEMO-001',
      label: 'Synthetic configuration',
      isActive: true,
      priceRial: 42_000_000n,
      product: { id: 'product-id', title: 'Synthetic laptop', slug: 'synthetic-laptop', modelName: 'Synthetic model' },
      inventoryBalance: null,
      supplierOffers: [{
        id: offerId, supplierId: 'supplier-id', variantId, supplierSku: 'SUP-001', customerOrderable: false,
        purchaseAmount: '99.12345678', purchaseCurrencyCode: 'IRR',
        supplier: { name: 'Synthetic supplier', status: 'ACTIVE' },
        stockSnapshots: [],
      }],
      inventoryDiscrepancies: [],
    });
    const prisma = {
      productVariant: { findUnique: findVariant },
      inventoryLedger: { findMany: vi.fn().mockResolvedValue([]), count: vi.fn().mockResolvedValue(0) },
      inventoryPolicy: { findUnique: vi.fn().mockResolvedValue(null) },
    } as unknown as PrismaService;
    const availability = { forVariants: vi.fn().mockResolvedValue(new Map([[variantId, 'UNKNOWN']])) } as unknown as AvailabilityService;
    const service = new InventoryService(prisma, availability);

    const result = await service.getInventoryDetail(variantId, 1, 30);
    expect(findVariant).toHaveBeenCalledWith(expect.objectContaining({
      select: expect.objectContaining({ id: true, sku: true, label: true, isActive: true }),
    }));
    expect(result.variant).not.toHaveProperty('priceRial');
    expect(result.suppliers[0]).not.toHaveProperty('purchaseAmount');
    expect(result.suppliers[0]).not.toHaveProperty('purchaseCurrencyCode');
    expect(() => JSON.stringify(result)).not.toThrow();
  });
});

describe('physical inventory ledger', () => {
  it('rejects a negative physical adjustment atomically instead of writing a ledger entry', async () => {
    const { service, update, ledgerCreate } = harness({ onHand: 1, reserved: 0, quarantined: 0, damaged: 0, safetyStock: 0 });
    await expect(service.postMovement(variantId, movement(InventoryMovementType.ADJUSTMENT, { onHandDelta: -2 }), actorId)).rejects.toThrow(BadRequestException);
    expect(update).not.toHaveBeenCalled();
    expect(ledgerCreate).not.toHaveBeenCalled();
  });

  it('prevents reservations above sellable stock after reservations, condition and safety stock', async () => {
    const { service, update, ledgerCreate } = harness({ onHand: 10, reserved: 2, quarantined: 1, damaged: 1, safetyStock: 2 });
    await expect(service.postMovement(variantId, movement(InventoryMovementType.RESERVE, { reservedDelta: 5 }), actorId)).rejects.toThrow('cannot exceed currently sellable');
    expect(update).not.toHaveBeenCalled();
    expect(ledgerCreate).not.toHaveBeenCalled();
  });

  it('posts a receipt only as a separately referenced physical event and records before/after state', async () => {
    const { service, state, ledgerRows } = harness({ onHand: 2, reserved: 0, quarantined: 0, damaged: 0, safetyStock: 1 });
    const result = await service.postMovement(variantId, movement(InventoryMovementType.RECEIPT, { onHandDelta: 4, supplierOfferId: offerId }), actorId);
    expect(state().onHand).toBe(6);
    expect(result.sellableQuantity).toBe(5);
    expect(ledgerRows).toHaveLength(1);
    expect(ledgerRows[0]).toMatchObject({ eventType: 'RECEIPT', onHandBefore: 2, onHandAfter: 6, supplierOfferId: offerId, actorId, reference: 'TEST-COUNT-01' });
  });

  it('locks the balance and serializes concurrent reservations so stock is not double-reserved', async () => {
    const h = harness({ onHand: 5, reserved: 0, quarantined: 0, damaged: 0, safetyStock: 0 });
    let queue = Promise.resolve();
    h.prisma.$transaction = vi.fn(async (callback: (transaction: unknown) => unknown, options?: { isolationLevel?: string }) => {
      const previous = queue;
      let release!: () => void;
      queue = new Promise<void>((resolve) => { release = resolve; });
      await previous;
      try {
        expect(options?.isolationLevel).toBe(Prisma.TransactionIsolationLevel.Serializable);
        return await callback(h.tx);
      } finally { release(); }
    }) as unknown as PrismaService['$transaction'];

    const results = await Promise.allSettled([
      h.service.postMovement(variantId, movement(InventoryMovementType.RESERVE, { reservedDelta: 3, reference: 'RESERVE-A' }), actorId),
      h.service.postMovement(variantId, movement(InventoryMovementType.RESERVE, { reservedDelta: 3, reference: 'RESERVE-B' }), actorId),
    ]);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1);
    expect(h.state().reserved).toBe(3);
    expect(h.ledgerRows).toHaveLength(1);
    expect(h.tx.$queryRaw).toHaveBeenCalledTimes(2);
  });

  it('rejects a supplier offer link if it does not point to the exact receiving variant', async () => {
    const h = harness({ onHand: 0, reserved: 0, quarantined: 0, damaged: 0, safetyStock: 0 });
    h.tx.supplierOffer.findFirst.mockResolvedValue(null);
    await expect(h.service.postMovement(variantId, movement(InventoryMovementType.RECEIPT, { onHandDelta: 1, supplierOfferId: offerId }), actorId)).rejects.toThrow('exact variant');
    expect(h.update).not.toHaveBeenCalled();
    expect(h.ledgerCreate).not.toHaveBeenCalled();
  });
});
