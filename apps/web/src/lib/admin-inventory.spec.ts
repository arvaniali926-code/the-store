import { describe, expect, it } from 'vitest';
import { buildInventoryMovementPayload, buildSupplierCostPayload, buildSupplierSnapshotPayload } from './admin-inventory';

describe('admin supplier/inventory form payloads', () => {
  it('keeps supplier-reported snapshots separate and validates source timestamps', () => {
    const snapshot = buildSupplierSnapshotPayload({ quantity: '12', source: 'manual-sample', notes: '' });
    expect(snapshot).toEqual({ quantity: 12, source: 'manual-sample' });
    expect(snapshot).not.toHaveProperty('onHandDelta');

    const unknown = buildSupplierSnapshotPayload({ quantity: '', source: 'reported-but-unquantified', notes: 'No numeric claim' });
    expect(unknown).toEqual({ source: 'reported-but-unquantified', notes: 'No numeric claim' });
    expect(unknown).not.toHaveProperty('quantity');

    expect(buildSupplierSnapshotPayload({ quantity: '0', source: 'manual', notes: '', reportedAt: '2026-12-17T10:00:00Z' })).toMatchObject({ quantity: 0, reportedAt: '2026-12-17T10:00:00.000Z' });
    expect(() => buildSupplierSnapshotPayload({ quantity: '', source: 'manual', notes: '', reportedAt: '2099-01-01T00:00:00Z' })).toThrow();
  });

  it('requires an explicit physical receipt to post on-hand stock', () => {
    const payload = buildInventoryMovementPayload({ eventType: 'RECEIPT', amount: '4', condition: 'damaged', reason: 'Accepted test receipt', reference: 'TEST-REC-1', supplierOfferId: 'offer-id', releaseReserved: false });
    expect(payload).toMatchObject({ eventType: 'RECEIPT', onHandDelta: 4, supplierOfferId: 'offer-id', reference: 'TEST-REC-1' });
    expect(payload).not.toHaveProperty('supplierQuantity');
  });

  it('creates signed reservation and damage movements without silently changing on-hand', () => {
    const reserve = buildInventoryMovementPayload({ eventType: 'RESERVE', amount: '-3', condition: 'damaged', reason: 'Internal allocation', reference: 'ALLOC-3', supplierOfferId: '', releaseReserved: false });
    expect(reserve).toMatchObject({ reservedDelta: 3 });
    expect(reserve).not.toHaveProperty('onHandDelta');

    const condition = buildInventoryMovementPayload({ eventType: 'CONDITION_CHANGE', amount: '2', condition: 'damaged', reason: 'Inspection', reference: 'QA-1', supplierOfferId: '', releaseReserved: false });
    expect(condition).toMatchObject({ damagedDelta: 2 });
    expect(condition).not.toHaveProperty('onHandDelta');
  });

  it('rejects zero, fractional and unsafe movement quantities', () => {
    const base = { eventType: 'ADJUSTMENT' as const, condition: 'quarantined' as const, reason: 'Count correction', reference: 'COUNT-1', supplierOfferId: '', releaseReserved: false };
    expect(() => buildInventoryMovementPayload({ ...base, amount: '0' })).toThrow();
    expect(() => buildInventoryMovementPayload({ ...base, amount: '1.5' })).toThrow();
    expect(() => buildInventoryMovementPayload({ ...base, amount: '9007199254740992' })).toThrow();
  });

  it('preserves supplier cost as an exact string, never converting through Number', () => {
    const exact = '1234567890123456.12345678';
    const payload = buildSupplierCostPayload({ amount: exact, currencyCode: 'EUR', reason: 'Quote changed' });
    expect(payload.amount).toBe(exact);
    expect(payload).toEqual({ amount: exact, currencyCode: 'EUR', source: 'admin-entry', reason: 'Quote changed' });
    expect(() => buildSupplierCostPayload({ amount: '1.000000001', currencyCode: 'EUR', reason: 'Too precise' })).toThrow();
  });
});
