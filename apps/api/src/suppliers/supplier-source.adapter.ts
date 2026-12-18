/**
 * Future-only boundary for supplier stock sources. No adapter implementation,
 * scheduler, credentials, network client, or autonomous sync is registered in
 * Mission 5; current snapshots are entered and reviewed by an administrator.
 */
export interface SupplierOfferIdentity {
  supplierId: string;
  offerId: string;
  variantId: string;
  supplierSku: string | null;
}

export interface SupplierStockObservation {
  sourceKey: string;
  observedAt: string | null;
  quantity: number | null;
  externalReference: string | null;
}

export interface SupplierSourceAdapter {
  readonly sourceKey: string;
  readStock(offer: Readonly<SupplierOfferIdentity>): Promise<SupplierStockObservation>;
}
