export type AvailabilityStatus = 'READY_TO_SHIP' | 'ORDERABLE' | 'OUT_OF_STOCK' | 'STALE' | 'UNKNOWN';
export type SnapshotFreshness = 'FRESH' | 'STALE' | 'UNKNOWN' | 'UNVERIFIED' | 'REJECTED';

export interface AvailabilitySnapshot {
  quantity: number | null;
  verificationStatus: 'UNVERIFIED' | 'VERIFIED' | 'REJECTED' | string;
  receivedAt: Date | string;
  reportedAt?: Date | string | null;
  supplierActive: boolean;
  offerActive: boolean;
  customerOrderable: boolean;
}

export interface AvailabilityInput {
  balance: { onHand: number; reserved: number; quarantined: number; damaged: number; safetyStock: number } | null;
  snapshots: AvailabilitySnapshot[];
  supplierSnapshotTtlMinutes: number | null;
  supplierStockOrderable: boolean;
}

export function sellableQuantity(balance: AvailabilityInput['balance']): number | null {
  if (!balance) return null;
  return Math.max(0, balance.onHand - balance.reserved - balance.quarantined - balance.damaged - balance.safetyStock);
}

export function snapshotFreshness(
  snapshot: Pick<AvailabilitySnapshot, 'quantity' | 'verificationStatus' | 'receivedAt' | 'reportedAt'> | null,
  ttlMinutes: number | null,
  now = new Date(),
): SnapshotFreshness {
  if (!snapshot || snapshot.quantity === null || snapshot.quantity < 0) return 'UNKNOWN';
  if (snapshot.verificationStatus === 'REJECTED') return 'REJECTED';
  if (snapshot.verificationStatus !== 'VERIFIED') return 'UNVERIFIED';
  if (ttlMinutes === null || !Number.isSafeInteger(ttlMinutes) || ttlMinutes < 1) return 'UNKNOWN';
  const sourceTime = snapshot.reportedAt ?? snapshot.receivedAt;
  const sourceTimestamp = new Date(sourceTime).getTime();
  if (!Number.isFinite(sourceTimestamp) || sourceTimestamp > now.getTime()) return 'UNKNOWN';
  return now.getTime() - sourceTimestamp > ttlMinutes * 60_000 ? 'STALE' : 'FRESH';
}

/**
 * Customer-safe summary. Supplier quantities never become store on-hand, and
 * supplier-reported availability is used only when both explicit policy gates
 * (global policy and per-offer opt-in) plus a verified, fresh snapshot pass.
 */
export function computeAvailability(input: AvailabilityInput, now = new Date()): AvailabilityStatus {
  const physicalSellable = sellableQuantity(input.balance);
  if (physicalSellable !== null && physicalSellable > 0) return 'READY_TO_SHIP';

  const candidates = input.snapshots.filter((item) => item.supplierActive && item.offerActive && item.customerOrderable);
  const evaluated = candidates.map((item) => ({
    quantity: item.quantity,
    freshness: snapshotFreshness(item, input.supplierSnapshotTtlMinutes, now),
  }));
  const fresh = evaluated.filter((item) => item.freshness === 'FRESH');

  if (input.supplierStockOrderable && input.supplierSnapshotTtlMinutes !== null && fresh.some((item) => (item.quantity ?? 0) > 0)) {
    return 'ORDERABLE';
  }
  if (
    input.supplierStockOrderable && candidates.length > 0 && fresh.length === candidates.length &&
    fresh.every((item) => item.quantity === 0)
  ) return 'OUT_OF_STOCK';
  if (evaluated.some((item) => item.freshness === 'STALE')) return 'STALE';
  return 'UNKNOWN';
}

export function summarizeAvailability(statuses: AvailabilityStatus[]): AvailabilityStatus {
  if (statuses.includes('READY_TO_SHIP')) return 'READY_TO_SHIP';
  if (statuses.includes('ORDERABLE')) return 'ORDERABLE';
  if (statuses.length > 0 && statuses.every((status) => status === 'OUT_OF_STOCK')) return 'OUT_OF_STOCK';
  if (statuses.includes('STALE')) return 'STALE';
  return 'UNKNOWN';
}
