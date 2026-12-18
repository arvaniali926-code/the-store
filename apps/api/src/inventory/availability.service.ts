import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AvailabilityInput, AvailabilityStatus, computeAvailability } from './availability';

@Injectable()
export class AvailabilityService {
  constructor(private readonly prisma: PrismaService) {}

  async forVariants(variantIds: string[], now = new Date()): Promise<Map<string, AvailabilityStatus>> {
    const result = new Map<string, AvailabilityStatus>();
    for (const id of variantIds) result.set(id, 'UNKNOWN');
    if (!variantIds.length) return result;
    const [balances, policy, offers] = await Promise.all([
      this.prisma.inventoryBalance.findMany({ where: { variantId: { in: variantIds } }, select: { variantId: true, onHand: true, reserved: true, quarantined: true, damaged: true, safetyStock: true } }),
      this.prisma.inventoryPolicy.findUnique({ where: { id: 'global' }, select: { supplierSnapshotTtlMinutes: true, supplierStockOrderable: true } }),
      this.prisma.supplierOffer.findMany({
        where: { variantId: { in: variantIds }, isActive: true },
        select: {
          variantId: true, isActive: true, customerOrderable: true,
          supplier: { select: { status: true } },
          stockSnapshots: { orderBy: { receivedAt: 'desc' }, take: 1, select: { quantity: true, verificationStatus: true, reportedAt: true, receivedAt: true } },
        },
      }),
    ]);
    const balanceByVariant = new Map(balances.map(({ variantId, ...balance }) => [variantId, balance]));
    const offersByVariant = new Map<string, AvailabilityInput['snapshots']>();
    for (const offer of offers) {
      const latest = offer.stockSnapshots[0];
      const list = offersByVariant.get(offer.variantId) ?? [];
      if (latest) list.push({
        quantity: latest.quantity,
        verificationStatus: latest.verificationStatus,
        receivedAt: latest.receivedAt,
        reportedAt: latest.reportedAt,
        supplierActive: offer.supplier.status === 'ACTIVE',
        offerActive: offer.isActive,
        customerOrderable: offer.customerOrderable,
      });
      else if (offer.isActive && offer.supplier.status === 'ACTIVE') list.push({
        quantity: null, verificationStatus: 'UNVERIFIED', receivedAt: now,
        supplierActive: true, offerActive: true, customerOrderable: offer.customerOrderable,
      });
      offersByVariant.set(offer.variantId, list);
    }
    for (const id of variantIds) {
      result.set(id, computeAvailability({
        balance: balanceByVariant.get(id) ?? null,
        snapshots: offersByVariant.get(id) ?? [],
        supplierSnapshotTtlMinutes: policy?.supplierSnapshotTtlMinutes ?? null,
        supplierStockOrderable: policy?.supplierStockOrderable ?? false,
      }, now));
    }
    return result;
  }
}
