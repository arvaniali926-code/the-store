import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InventoryDiscrepancyStatus, Prisma } from '@prisma/client';
import { appendAudit } from '../common/audit';
import { normalizeSearch } from '../common/normalization';
import { PrismaService } from '../prisma/prisma.service';
import { AvailabilityService } from './availability.service';
import { CreateDiscrepancyDto, InventoryMovementDto, InventoryMovementType, UpdateAlertRuleDto, UpdateInventoryPolicyDto } from './inventory.dto';
import { snapshotFreshness, sellableQuantity } from './availability';

const POLICY_ID = 'global';
const ALERT_RULES = ['LOW_SELLABLE_STOCK', 'STALE_SUPPLIER_SNAPSHOT', 'OPEN_DISCREPANCY', 'NO_ACTIVE_SUPPLIER'] as const;
type AlertRuleKey = typeof ALERT_RULES[number];
type InventoryState = { onHand: number; reserved: number; quarantined: number; damaged: number; safetyStock: number };

function publicBalanceView(balance: (InventoryState & { id: string; version: number; updatedAt: Date }) | null) {
  if (!balance) return { balance: null, sellableQuantity: null, tracked: false };
  return { balance, sellableQuantity: sellableQuantity(balance), tracked: true };
}

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService, private readonly availability: AvailabilityService) {}

  async listInventory(params: { q?: string; page: number; pageSize: number; sort: 'title' | 'sku' | 'updated'; tracked?: boolean }) {
    const q = params.q ? normalizeSearch(params.q) : undefined;
    const where: Prisma.ProductVariantWhereInput = {
      isActive: true,
      ...(params.tracked === undefined ? {} : { inventoryBalance: params.tracked ? { isNot: null } : { is: null } }),
      ...(q ? { OR: [
        { sku: { contains: q, mode: 'insensitive' } },
        { label: { contains: q, mode: 'insensitive' } },
        { product: { title: { contains: q, mode: 'insensitive' } } },
        { product: { modelName: { contains: q, mode: 'insensitive' } } },
      ] } : {}),
    };
    const orderBy: Prisma.ProductVariantOrderByWithRelationInput = params.sort === 'sku'
      ? { sku: 'asc' }
      : params.sort === 'updated' ? { updatedAt: 'desc' } : { product: { title: 'asc' } };
    const [variants, total] = await Promise.all([
      this.prisma.productVariant.findMany({
        where, orderBy, skip: (params.page - 1) * params.pageSize, take: params.pageSize,
        include: { product: { select: { id: true, title: true, slug: true, modelName: true } }, inventoryBalance: true },
      }),
      this.prisma.productVariant.count({ where }),
    ]);
    const states = await this.availability.forVariants(variants.map((variant) => variant.id));
    return {
      items: variants.map(({ inventoryBalance, ...variant }) => ({
        id: variant.id,
        sku: variant.sku,
        label: variant.label,
        isActive: variant.isActive,
        product: variant.product,
        ...publicBalanceView(inventoryBalance),
        availability: states.get(variant.id) ?? 'UNKNOWN',
      })),
      pagination: { page: params.page, pageSize: params.pageSize, total, totalPages: Math.ceil(total / params.pageSize) },
    };
  }

  async getInventoryDetail(variantId: string, page: number, pageSize: number) {
    const variant = await this.prisma.productVariant.findUnique({
      where: { id: variantId },
      select: {
        id: true, sku: true, label: true, isActive: true,
        product: { select: { id: true, title: true, slug: true, modelName: true } },
        inventoryBalance: true,
        supplierOffers: {
          where: { isActive: true, supplier: { status: 'ACTIVE' } },
          select: {
            id: true, supplierId: true, variantId: true, supplierSku: true, customerOrderable: true,
            supplier: { select: { name: true, status: true } },
            stockSnapshots: { orderBy: { receivedAt: 'desc' }, take: 5 },
          },
          orderBy: { createdAt: 'desc' },
        },
        inventoryDiscrepancies: { orderBy: { createdAt: 'desc' }, take: 20 },
      },
    });
    if (!variant) throw new NotFoundException('Product variant not found.');
    const where = { variantId };
    const [ledger, ledgerCount, ttl, availability] = await Promise.all([
      this.prisma.inventoryLedger.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.inventoryLedger.count({ where }),
      this.getSnapshotTtl(),
      this.availability.forVariants([variantId]),
    ]);
    const { inventoryBalance, supplierOffers, inventoryDiscrepancies } = variant;
    return {
      variant: {
        id: variant.id,
        sku: variant.sku,
        label: variant.label,
        isActive: variant.isActive,
        product: variant.product,
      },
      ...publicBalanceView(inventoryBalance),
      availability: availability.get(variantId) ?? 'UNKNOWN',
      suppliers: supplierOffers.map((offer) => ({
        id: offer.id,
        supplierId: offer.supplierId,
        variantId: offer.variantId,
        supplierSku: offer.supplierSku,
        customerOrderable: offer.customerOrderable,
        supplier: offer.supplier,
        stockSnapshots: offer.stockSnapshots.map((snapshot) => this.snapshotView(snapshot, ttl)),
      })),
      discrepancies: inventoryDiscrepancies,
      ledger: {
        items: ledger,
        pagination: { page, pageSize, total: ledgerCount, totalPages: Math.ceil(ledgerCount / pageSize) },
      },
    };
  }

  async postMovement(variantId: string, dto: InventoryMovementDto, actorId: string) {
    const deltas = {
      onHand: dto.onHandDelta ?? 0,
      reserved: dto.reservedDelta ?? 0,
      quarantined: dto.quarantinedDelta ?? 0,
      damaged: dto.damagedDelta ?? 0,
      safetyStock: dto.safetyStockDelta ?? 0,
    };
    this.validateMovement(dto, deltas);

    return this.prisma.$transaction(async (tx) => {
      const variant = await tx.productVariant.findUnique({ where: { id: variantId }, select: { id: true, isActive: true } });
      if (!variant?.isActive) throw new NotFoundException('Active product variant not found.');
      if (dto.supplierOfferId) {
        const offer = await tx.supplierOffer.findFirst({ where: { id: dto.supplierOfferId, variantId }, select: { id: true } });
        if (!offer) throw new BadRequestException('A receipt reference must use an offer for this exact variant.');
      }
      await tx.inventoryBalance.upsert({ where: { variantId }, create: { variantId }, update: {} });
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "InventoryBalance" WHERE "variantId" = ${variantId} FOR UPDATE`);
      const before = await tx.inventoryBalance.findUnique({ where: { variantId } });
      if (!before) throw new NotFoundException('Inventory balance could not be initialized.');
      const next: InventoryState = {
        onHand: before.onHand + deltas.onHand,
        reserved: before.reserved + deltas.reserved,
        quarantined: before.quarantined + deltas.quarantined,
        damaged: before.damaged + deltas.damaged,
        safetyStock: before.safetyStock + deltas.safetyStock,
      };
      this.validateState(next);
      if (dto.eventType === InventoryMovementType.RESERVE && deltas.reserved > (sellableQuantity(before) ?? 0)) {
        throw new BadRequestException('A reservation cannot exceed currently sellable physical stock.');
      }
      const updated = await tx.inventoryBalance.update({
        where: { id: before.id },
        data: { ...next, version: { increment: 1 } },
      });
      const entry = await tx.inventoryLedger.create({ data: {
        variantId,
        eventType: dto.eventType,
        onHandBefore: before.onHand, onHandAfter: updated.onHand,
        reservedBefore: before.reserved, reservedAfter: updated.reserved,
        quarantinedBefore: before.quarantined, quarantinedAfter: updated.quarantined,
        damagedBefore: before.damaged, damagedAfter: updated.damaged,
        safetyStockBefore: before.safetyStock, safetyStockAfter: updated.safetyStock,
        reason: dto.reason.trim(), reference: dto.reference.trim(), supplierOfferId: dto.supplierOfferId,
        actorId,
      } });
      await appendAudit(tx, {
        actorId, action: `INVENTORY_${dto.eventType}`, targetType: 'InventoryBalance', targetId: variantId,
        reason: dto.reason.trim(),
        beforeData: { onHand: before.onHand, reserved: before.reserved, quarantined: before.quarantined, damaged: before.damaged, safetyStock: before.safetyStock, version: before.version },
        afterData: { onHand: updated.onHand, reserved: updated.reserved, quarantined: updated.quarantined, damaged: updated.damaged, safetyStock: updated.safetyStock, version: updated.version, ledgerId: entry.id, reference: dto.reference.trim() },
      });
      return { ...publicBalanceView(updated), ledgerEntry: entry };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async getPolicy() {
    const policy = await this.prisma.inventoryPolicy.findUnique({ where: { id: POLICY_ID } });
    return policy ?? { id: POLICY_ID, supplierSnapshotTtlMinutes: null, supplierStockOrderable: false, updatedAt: null, updatedById: null };
  }

  async updatePolicy(dto: UpdateInventoryPolicyDto, actorId: string) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.inventoryPolicy.findUnique({ where: { id: POLICY_ID } });
      const updated = await tx.inventoryPolicy.upsert({
        where: { id: POLICY_ID },
        create: {
          id: POLICY_ID,
          supplierSnapshotTtlMinutes: dto.supplierSnapshotTtlMinutes ?? null,
          supplierStockOrderable: dto.supplierStockOrderable ?? false,
          updatedById: actorId,
        },
        update: {
          ...(dto.supplierSnapshotTtlMinutes !== undefined ? { supplierSnapshotTtlMinutes: dto.supplierSnapshotTtlMinutes } : {}),
          ...(dto.supplierStockOrderable !== undefined ? { supplierStockOrderable: dto.supplierStockOrderable } : {}),
          updatedById: actorId,
        },
      });
      await appendAudit(tx, { actorId, action: 'INVENTORY_POLICY_UPDATED', targetType: 'InventoryPolicy', targetId: POLICY_ID, beforeData: { supplierSnapshotTtlMinutes: before?.supplierSnapshotTtlMinutes ?? null, supplierStockOrderable: before?.supplierStockOrderable ?? false }, afterData: { supplierSnapshotTtlMinutes: updated.supplierSnapshotTtlMinutes, supplierStockOrderable: updated.supplierStockOrderable } });
      return updated;
    });
  }

  async createDiscrepancy(variantId: string, dto: CreateDiscrepancyDto, actorId: string) {
    return this.prisma.$transaction(async (tx) => {
      const variant = await tx.productVariant.findUnique({ where: { id: variantId }, select: { id: true } });
      if (!variant) throw new NotFoundException('Product variant not found.');
      const item = await tx.inventoryDiscrepancy.create({ data: {
        variantId, expectedCount: dto.expectedCount ?? null, observedCount: dto.observedCount,
        source: dto.source.trim(), notes: dto.notes?.trim() || null, actorId,
      } });
      await appendAudit(tx, { actorId, action: 'INVENTORY_DISCREPANCY_OPENED', targetType: 'InventoryDiscrepancy', targetId: item.id, afterData: { variantId, expectedCount: item.expectedCount, observedCount: item.observedCount, source: item.source, status: item.status } });
      return item;
    });
  }

  async listDiscrepancies(params: { status?: InventoryDiscrepancyStatus; page: number; pageSize: number }) {
    const where = params.status ? { status: params.status } : {};
    const [items, total] = await Promise.all([
      this.prisma.inventoryDiscrepancy.findMany({ where, include: { variant: { select: { id: true, sku: true, label: true, product: { select: { title: true } } } } }, orderBy: { createdAt: 'desc' }, skip: (params.page - 1) * params.pageSize, take: params.pageSize }),
      this.prisma.inventoryDiscrepancy.count({ where }),
    ]);
    return { items, pagination: { page: params.page, pageSize: params.pageSize, total, totalPages: Math.ceil(total / params.pageSize) } };
  }

  async resolveDiscrepancy(id: string, notes: string, actorId: string) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.inventoryDiscrepancy.findUnique({ where: { id } });
      if (!before) throw new NotFoundException('Inventory discrepancy not found.');
      if (before.status === InventoryDiscrepancyStatus.RESOLVED) throw new BadRequestException('Discrepancy is already resolved.');
      const combinedNotes = [before.notes, `Resolution: ${notes.trim()}`].filter(Boolean).join('\n');
      const updated = await tx.inventoryDiscrepancy.update({ where: { id }, data: {
        status: InventoryDiscrepancyStatus.RESOLVED, resolvedAt: new Date(), resolverId: actorId,
        notes: combinedNotes.slice(0, 500),
      } });
      await appendAudit(tx, { actorId, action: 'INVENTORY_DISCREPANCY_RESOLVED', targetType: 'InventoryDiscrepancy', targetId: id, reason: notes.trim(), beforeData: { status: before.status, notes: before.notes }, afterData: { status: updated.status, notes: updated.notes, resolvedAt: updated.resolvedAt?.toISOString() } });
      return updated;
    });
  }

  async listAlertRules() {
    const rules = await this.prisma.inventoryAlertRule.findMany({ orderBy: { key: 'asc' } });
    const byKey = new Map(rules.map((rule) => [rule.key, rule]));
    return { items: ALERT_RULES.map((key) => byKey.get(key) ?? { id: null, key, threshold: 0, isActive: false, updatedAt: null, updatedById: null }) };
  }

  async updateAlertRule(key: string, dto: UpdateAlertRuleDto, actorId: string) {
    if (!(ALERT_RULES as readonly string[]).includes(key)) throw new BadRequestException('Unknown inventory alert rule.');
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.inventoryAlertRule.findUnique({ where: { key } });
      const updated = await tx.inventoryAlertRule.upsert({
        where: { key },
        create: { key, threshold: dto.threshold, isActive: dto.isActive, updatedById: actorId },
        update: { threshold: dto.threshold, isActive: dto.isActive, updatedById: actorId },
      });
      await appendAudit(tx, { actorId, action: 'INVENTORY_ALERT_RULE_UPDATED', targetType: 'InventoryAlertRule', targetId: updated.id, beforeData: { key, threshold: before?.threshold ?? 0, isActive: before?.isActive ?? false }, afterData: { key, threshold: updated.threshold, isActive: updated.isActive } });
      return updated;
    });
  }

  async listAlerts(params: { page: number; pageSize: number }) {
    const { items: rules } = await this.listAlertRules();
    const active = new Map(rules.filter((rule) => rule.isActive).map((rule) => [rule.key, rule.threshold]));
    const alerts: Array<{ key: AlertRuleKey; variantId?: string; sku?: string; productTitle?: string; supplierName?: string; quantity?: number; source?: string; ageMinutes?: number; discrepancyId?: string; message: string; createdAt?: string }> = [];

    if (active.has('LOW_SELLABLE_STOCK')) {
      const balances = await this.prisma.inventoryBalance.findMany({ include: { variant: { select: { id: true, sku: true, product: { select: { title: true } } } } }, take: 5000 });
      const threshold = active.get('LOW_SELLABLE_STOCK') ?? 0;
      for (const balance of balances) {
        const qty = sellableQuantity(balance) ?? 0;
        if (qty <= threshold) alerts.push({ key: 'LOW_SELLABLE_STOCK', variantId: balance.variantId, sku: balance.variant.sku, productTitle: balance.variant.product.title, quantity: qty, message: `Sellable physical quantity is ${qty}; configured limit is ${threshold}.` });
      }
    }
    if (active.has('STALE_SUPPLIER_SNAPSHOT')) {
      const ttl = await this.getSnapshotTtl();
      const offers = await this.prisma.supplierOffer.findMany({ where: { isActive: true, supplier: { status: 'ACTIVE' } }, include: { supplier: { select: { name: true } }, variant: { select: { id: true, sku: true, product: { select: { title: true } } } }, stockSnapshots: { orderBy: { receivedAt: 'desc' }, take: 1 } }, take: 5000 });
      const graceMinutes = active.get('STALE_SUPPLIER_SNAPSHOT') ?? 0;
      for (const offer of offers) {
        const snapshot = offer.stockSnapshots[0];
        if (!snapshot || ttl === null || snapshotFreshness(snapshot, ttl) !== 'STALE') continue;
        const sourceTime = snapshot.reportedAt ?? snapshot.receivedAt;
        const ageMinutes = Math.floor((Date.now() - sourceTime.getTime()) / 60_000);
        if (ageMinutes <= ttl + graceMinutes) continue;
        alerts.push({ key: 'STALE_SUPPLIER_SNAPSHOT', variantId: offer.variantId, sku: offer.variant.sku, productTitle: offer.variant.product.title, supplierName: offer.supplier.name, quantity: snapshot.quantity ?? undefined, source: snapshot.source, ageMinutes, message: `Supplier snapshot exceeded TTL plus ${graceMinutes} minutes of configured alert grace.` });
      }
    }
    if (active.has('OPEN_DISCREPANCY')) {
      const threshold = active.get('OPEN_DISCREPANCY') ?? 0;
      const discrepancies = await this.prisma.inventoryDiscrepancy.findMany({ where: { status: InventoryDiscrepancyStatus.OPEN }, include: { variant: { select: { id: true, sku: true, product: { select: { title: true } } } } }, orderBy: { createdAt: 'desc' }, take: 5000 });
      if (discrepancies.length > threshold) for (const item of discrepancies) alerts.push({ key: 'OPEN_DISCREPANCY', variantId: item.variantId, sku: item.variant.sku, productTitle: item.variant.product.title, discrepancyId: item.id, createdAt: item.createdAt.toISOString(), message: `Open inventory discrepancy from ${item.source}.` });
    }
    if (active.has('NO_ACTIVE_SUPPLIER')) {
      const threshold = active.get('NO_ACTIVE_SUPPLIER') ?? 0;
      const variants = await this.prisma.productVariant.findMany({ where: { isActive: true, supplierOffers: { none: { isActive: true, supplier: { status: 'ACTIVE' } } } }, select: { id: true, sku: true, product: { select: { title: true } } }, take: 5000 });
      if (variants.length > threshold) for (const variant of variants) alerts.push({ key: 'NO_ACTIVE_SUPPLIER', variantId: variant.id, sku: variant.sku, productTitle: variant.product.title, message: 'No active supplier offer is configured for this variant.' });
    }
    alerts.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '') || a.key.localeCompare(b.key));
    const total = alerts.length;
    const items = alerts.slice((params.page - 1) * params.pageSize, params.page * params.pageSize);
    return { items, pagination: { page: params.page, pageSize: params.pageSize, total, totalPages: Math.ceil(total / params.pageSize) }, outboundNotifications: false };
  }

  async getSnapshotTtl(): Promise<number | null> {
    const policy = await this.prisma.inventoryPolicy.findUnique({ where: { id: POLICY_ID }, select: { supplierSnapshotTtlMinutes: true } });
    return policy?.supplierSnapshotTtlMinutes ?? null;
  }

  private snapshotView(snapshot: { id: string; offerId: string; quantity: number | null; source: string; reportedAt: Date | null; receivedAt: Date; verificationStatus: string; verifiedAt: Date | null; reviewerId: string | null; notes: string | null }, ttl: number | null) {
    return { ...snapshot, freshness: snapshotFreshness(snapshot, ttl), reportedAt: snapshot.reportedAt?.toISOString() ?? null, receivedAt: snapshot.receivedAt.toISOString(), verifiedAt: snapshot.verifiedAt?.toISOString() ?? null };
  }

  private validateState(state: InventoryState): void {
    const values = Object.values(state);
    if (values.some((value) => !Number.isSafeInteger(value) || value < 0 || value > 1_000_000_000)) throw new BadRequestException('Inventory counts must remain non-negative whole quantities within the supported limit.');
    if (state.reserved + state.quarantined + state.damaged > state.onHand) throw new BadRequestException('Reserved, quarantined and damaged counts cannot exceed physical on-hand stock.');
  }

  private validateMovement(dto: InventoryMovementDto, deltas: InventoryState): void {
    const nonzero = Object.entries(deltas).filter(([, value]) => value !== 0).map(([key]) => key);
    const only = (...allowed: (keyof InventoryState)[]) => nonzero.every((key) => allowed.includes(key as keyof InventoryState));
    const valid = (() => {
      switch (dto.eventType) {
        case InventoryMovementType.RECEIPT: return deltas.onHand > 0 && only('onHand');
        case InventoryMovementType.ADJUSTMENT: return deltas.onHand !== 0 && only('onHand');
        case InventoryMovementType.RESERVE: return deltas.reserved > 0 && only('reserved');
        case InventoryMovementType.RELEASE: return deltas.reserved < 0 && only('reserved');
        case InventoryMovementType.DISPATCH: return deltas.onHand < 0 && deltas.reserved <= 0 && only('onHand', 'reserved');
        case InventoryMovementType.CONDITION_CHANGE: return (deltas.quarantined !== 0 || deltas.damaged !== 0) && only('quarantined', 'damaged');
        case InventoryMovementType.SAFETY_STOCK: return deltas.safetyStock !== 0 && only('safetyStock');
        default: return false;
      }
    })();
    if (!valid) throw new BadRequestException('Movement deltas do not match the selected inventory event type.');
    if (dto.supplierOfferId && dto.eventType !== InventoryMovementType.RECEIPT) throw new BadRequestException('A supplier offer may only be linked to an accepted physical receipt.');
    if (!dto.reason.trim() || !dto.reference.trim()) throw new BadRequestException('Every ledger event requires a reason and an external or administrative reference.');
  }
}
