export type InventoryEventType = 'RECEIPT' | 'ADJUSTMENT' | 'RESERVE' | 'RELEASE' | 'DISPATCH' | 'CONDITION_CHANGE' | 'SAFETY_STOCK';

export interface InventoryMovementDraft {
  eventType: InventoryEventType;
  amount: string;
  condition: 'quarantined' | 'damaged';
  reason: string;
  reference: string;
  supplierOfferId: string;
  releaseReserved: boolean;
}

export function buildInventoryMovementPayload(draft: InventoryMovementDraft): Record<string, unknown> {
  const quantity = Number(draft.amount);
  if (!Number.isSafeInteger(quantity) || quantity === 0 || Math.abs(quantity) > 1_000_000_000) {
    throw new Error('مقدار باید عدد صحیح، غیرصفر و در محدودهٔ پشتیبانی باشد.');
  }
  if (draft.reason.trim().length < 3 || draft.reference.trim().length < 2) {
    throw new Error('دلیل و مرجع عملیات الزامی است.');
  }
  const absolute = Math.abs(quantity);
  const payload: Record<string, unknown> = { eventType: draft.eventType, reason: draft.reason.trim(), reference: draft.reference.trim() };
  if (draft.eventType === 'RECEIPT') {
    payload.onHandDelta = absolute;
    if (draft.supplierOfferId) payload.supplierOfferId = draft.supplierOfferId;
  }
  if (draft.eventType === 'ADJUSTMENT') payload.onHandDelta = quantity;
  if (draft.eventType === 'RESERVE') payload.reservedDelta = absolute;
  if (draft.eventType === 'RELEASE') payload.reservedDelta = -absolute;
  if (draft.eventType === 'DISPATCH') {
    payload.onHandDelta = -absolute;
    if (draft.releaseReserved) payload.reservedDelta = -absolute;
  }
  if (draft.eventType === 'CONDITION_CHANGE') payload[draft.condition === 'damaged' ? 'damagedDelta' : 'quarantinedDelta'] = quantity;
  if (draft.eventType === 'SAFETY_STOCK') payload.safetyStockDelta = quantity;
  return payload;
}

export function buildSupplierSnapshotPayload(input: { quantity: string; source: string; notes: string; reportedAt?: string }): Record<string, unknown> {
  if (input.source.trim().length < 2) throw new Error('منبع گزارش الزامی است.');
  const payload: Record<string, unknown> = { source: input.source.trim() };
  if (input.quantity !== '') {
    const quantity = Number(input.quantity);
    if (!Number.isSafeInteger(quantity) || quantity < 0 || quantity > 1_000_000_000) throw new Error('تعداد گزارش‌شده باید عدد صحیح نامنفی باشد.');
    payload.quantity = quantity;
  }
  if (input.reportedAt?.trim()) {
    const reportedAt = new Date(input.reportedAt);
    if (!Number.isFinite(reportedAt.getTime()) || reportedAt.getTime() > Date.now()) throw new Error('زمان گزارش باید معتبر و در گذشته باشد.');
    payload.reportedAt = reportedAt.toISOString();
  }
  if (input.notes.trim()) payload.notes = input.notes.trim();
  return payload;
}

/** Purchase-cost strings stay strings end-to-end; no Number/Float conversion. */
export function buildSupplierCostPayload(input: { amount: string; currencyCode: string; reason: string }) {
  if (!/^\d{1,16}(?:\.\d{1,8})?$/.test(input.amount)) throw new Error('هزینه باید رقم ده‌دهی دقیق باشد.');
  if (!/^[A-Z]{3}$/.test(input.currencyCode)) throw new Error('کد ارز نامعتبر است.');
  if (input.reason.trim().length < 3) throw new Error('دلیل تغییر هزینه الزامی است.');
  return { amount: input.amount, currencyCode: input.currencyCode, source: 'admin-entry', reason: input.reason.trim() };
}
