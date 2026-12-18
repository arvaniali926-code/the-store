import { describe, expect, it } from 'vitest';
import { AvailabilityInput, computeAvailability, sellableQuantity, snapshotFreshness, summarizeAvailability } from './availability';

const now = new Date('2026-12-18T12:00:00.000Z');
const fresh = {
  quantity: 8,
  verificationStatus: 'VERIFIED',
  receivedAt: '2026-12-18T11:55:00.000Z',
  supplierActive: true,
  offerActive: true,
  customerOrderable: true,
};
const base: AvailabilityInput = {
  balance: null,
  snapshots: [],
  supplierSnapshotTtlMinutes: 60,
  supplierStockOrderable: false,
};

describe('customer-facing availability policy', () => {
  it('subtracts reservations, quarantine, damage and safety stock only from physical on-hand', () => {
    expect(sellableQuantity({ onHand: 20, reserved: 3, quarantined: 2, damaged: 1, safetyStock: 4 })).toBe(10);
    expect(sellableQuantity({ onHand: 2, reserved: 0, quarantined: 1, damaged: 1, safetyStock: 1 })).toBe(0);
    expect(sellableQuantity(null)).toBeNull();
  });

  it('never adds supplier-reported quantity to physical or marks it ready to ship', () => {
    const result = computeAvailability({ ...base, snapshots: [fresh] }, now);
    expect(result).toBe('UNKNOWN');
    expect(sellableQuantity(base.balance)).toBeNull();
  });

  it('marks physical sellable stock ready even when an unrelated supplier snapshot is stale', () => {
    const result = computeAvailability({
      ...base,
      balance: { onHand: 5, reserved: 1, quarantined: 0, damaged: 0, safetyStock: 0 },
      snapshots: [{ ...fresh, receivedAt: '2026-12-18T08:00:00.000Z' }],
    }, now);
    expect(result).toBe('READY_TO_SHIP');
  });

  it('requires both policy gates, verification and freshness before supplier stock is orderable', () => {
    expect(computeAvailability({ ...base, snapshots: [fresh], supplierStockOrderable: true }, now)).toBe('ORDERABLE');
    expect(computeAvailability({ ...base, snapshots: [{ ...fresh, customerOrderable: false }], supplierStockOrderable: true }, now)).toBe('UNKNOWN');
    expect(computeAvailability({ ...base, snapshots: [fresh], supplierSnapshotTtlMinutes: null, supplierStockOrderable: true }, now)).toBe('UNKNOWN');
    expect(computeAvailability({ ...base, snapshots: [{ ...fresh, verificationStatus: 'UNVERIFIED' }], supplierStockOrderable: true }, now)).toBe('UNKNOWN');
  });

  it('does not treat stale, rejected or unknown snapshots as definite availability', () => {
    const stale = { ...fresh, receivedAt: '2026-12-18T10:00:00.000Z' };
    expect(snapshotFreshness(stale, 60, now)).toBe('STALE');
    expect(snapshotFreshness({ ...fresh, reportedAt: '2026-12-18T09:00:00.000Z', receivedAt: '2026-12-18T11:59:00.000Z' }, 60, now)).toBe('STALE');
    expect(snapshotFreshness({ ...fresh, receivedAt: '2026-12-18T12:01:00.000Z' }, 60, now)).toBe('UNKNOWN');
    expect(snapshotFreshness({ ...fresh, reportedAt: '2026-12-18T12:01:00.000Z' }, 60, now)).toBe('UNKNOWN');
    expect(snapshotFreshness({ ...fresh, reportedAt: 'not-a-date' }, 60, now)).toBe('UNKNOWN');
    expect(computeAvailability({ ...base, snapshots: [stale], supplierStockOrderable: true }, now)).toBe('STALE');
    expect(computeAvailability({ ...base, snapshots: [{ ...fresh, verificationStatus: 'REJECTED' }], supplierStockOrderable: true }, now)).toBe('UNKNOWN');
    expect(snapshotFreshness({ ...fresh, quantity: null }, 60, now)).toBe('UNKNOWN');
  });

  it('reports out-of-stock only when every orderable supplier offer is freshly verified at zero', () => {
    expect(computeAvailability({ ...base, snapshots: [{ ...fresh, quantity: 0 }], supplierStockOrderable: true }, now)).toBe('OUT_OF_STOCK');
    expect(computeAvailability({ ...base, snapshots: [{ ...fresh, quantity: 0 }, { ...fresh, quantity: null }], supplierStockOrderable: true }, now)).toBe('UNKNOWN');
    expect(computeAvailability({ ...base, snapshots: [{ ...fresh, quantity: 0 }], supplierStockOrderable: false }, now)).toBe('UNKNOWN');
    expect(computeAvailability(base, now)).toBe('UNKNOWN');
  });

  it('summarizes variants without claiming orderability when all states are stale or unknown', () => {
    expect(summarizeAvailability(['UNKNOWN', 'STALE'])).toBe('STALE');
    expect(summarizeAvailability(['ORDERABLE', 'STALE'])).toBe('ORDERABLE');
    expect(summarizeAvailability(['READY_TO_SHIP', 'ORDERABLE'])).toBe('READY_TO_SHIP');
    expect(summarizeAvailability(['OUT_OF_STOCK', 'OUT_OF_STOCK'])).toBe('OUT_OF_STOCK');
  });
});
