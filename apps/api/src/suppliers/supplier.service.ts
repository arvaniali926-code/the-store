import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, SupplierStatus, SnapshotVerificationStatus } from '@prisma/client';
import { appendAudit } from '../common/audit';
import { PrismaService } from '../prisma/prisma.service';
import { snapshotFreshness } from '../inventory/availability';
import { CreateSupplierCategoryDto, CreateSupplierDto, CreateSupplierOfferDto, ChangeSupplierCostDto, UpdateSupplierDto } from './supplier.dto';
import { normalizeSearch } from '../common/normalization';

const GLOBAL_ID = 'global';

@Injectable()
export class SupplierService {
  constructor(private readonly prisma: PrismaService) {}

  async searchVariants(params: { q?: string; page: number; pageSize: number }) {
    const q = params.q ? normalizeSearch(params.q) : undefined;
    const where: Prisma.ProductVariantWhereInput = {
      isActive: true,
      product: { publicationStatus: 'PUBLISHED' },
      ...(q ? { OR: [
        { sku: { contains: q, mode: 'insensitive' } },
        { label: { contains: q, mode: 'insensitive' } },
        { product: { title: { contains: q, mode: 'insensitive' } } },
        { product: { modelName: { contains: q, mode: 'insensitive' } } },
      ] } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.productVariant.findMany({ where, select: { id: true, sku: true, partNumber: true, label: true, product: { select: { title: true, slug: true } } }, orderBy: [{ product: { title: 'asc' } }, { sku: 'asc' }], skip: (params.page - 1) * params.pageSize, take: params.pageSize }),
      this.prisma.productVariant.count({ where }),
    ]);
    return { items, pagination: { page: params.page, pageSize: params.pageSize, total, totalPages: Math.ceil(total / params.pageSize) } };
  }

  async listCategories() {
    const items = await this.prisma.supplierCategory.findMany({
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
      include: { _count: { select: { suppliers: true } } },
    });
    return { items: items.map(({ _count, ...item }) => ({ ...item, supplierCount: _count.suppliers })) };
  }

  async createCategory(dto: CreateSupplierCategoryDto, actorId: string) {
    const key = dto.key.trim().toLowerCase();
    const name = dto.name.trim();
    return this.prisma.$transaction(async (tx) => {
      const item = await tx.supplierCategory.create({ data: { key, name } });
      await appendAudit(tx, { actorId, action: 'SUPPLIER_CATEGORY_CREATED', targetType: 'SupplierCategory', targetId: item.id, afterData: { key, name } });
      return item;
    });
  }

  async updateCategory(id: string, dto: { name?: string; isActive?: boolean }, actorId: string) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.supplierCategory.findUnique({ where: { id } });
      if (!before) throw new NotFoundException('Supplier category not found.');
      const updated = await tx.supplierCategory.update({ where: { id }, data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      } });
      await appendAudit(tx, { actorId, action: 'SUPPLIER_CATEGORY_UPDATED', targetType: 'SupplierCategory', targetId: id, beforeData: { name: before.name, isActive: before.isActive }, afterData: { name: updated.name, isActive: updated.isActive } });
      return updated;
    });
  }

  async listSuppliers(params: { q?: string; categoryId?: string; status?: SupplierStatus; page: number; pageSize: number; sort: 'name' | 'created' | 'status' }) {
    const q = params.q ? normalizeSearch(params.q) : undefined;
    const where: Prisma.SupplierWhereInput = {
      ...(params.categoryId ? { categoryId: params.categoryId } : {}),
      ...(params.status ? { status: params.status } : {}),
      ...(q ? { OR: ['name', 'legalName', 'contactName', 'email', 'phone'].map((field) => ({ [field]: { contains: q, mode: 'insensitive' as const } })) } : {}),
    };
    const orderBy: Prisma.SupplierOrderByWithRelationInput = params.sort === 'status'
      ? { status: 'asc' }
      : params.sort === 'created' ? { createdAt: 'desc' } : { name: 'asc' };
    const [items, total] = await Promise.all([
      this.prisma.supplier.findMany({ where, include: { category: true, _count: { select: { offers: true } } }, orderBy, skip: (params.page - 1) * params.pageSize, take: params.pageSize }),
      this.prisma.supplier.count({ where }),
    ]);
    return {
      items: items.map(({ _count, ...supplier }) => ({ ...supplier, offerCount: _count.offers })),
      pagination: { page: params.page, pageSize: params.pageSize, total, totalPages: Math.ceil(total / params.pageSize) },
    };
  }

  async getSupplier(id: string) {
    const item = await this.prisma.supplier.findUnique({
      where: { id },
      include: {
        category: true,
        offers: {
          orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
          include: {
            variant: { select: { id: true, sku: true, label: true, product: { select: { title: true, slug: true } } } },
            stockSnapshots: { orderBy: { receivedAt: 'desc' }, take: 1 },
            _count: { select: { costHistory: true } },
          },
        },
      },
    });
    if (!item) throw new NotFoundException('Supplier not found.');
    const snapshotTtl = await this.getGlobalTtl();
    return {
      ...item,
      offers: item.offers.map(({ stockSnapshots, _count, purchaseAmount, ...offer }) => ({
        ...offer,
        purchaseAmount: purchaseAmount?.toString() ?? null,
        costHistoryCount: _count.costHistory,
        latestSnapshot: stockSnapshots[0] ? this.snapshotView(stockSnapshots[0], snapshotTtl) : null,
      })),
    };
  }

  async createSupplier(dto: CreateSupplierDto, actorId: string) {
    return this.prisma.$transaction(async (tx) => {
      if (dto.categoryId) {
        const category = await tx.supplierCategory.findUnique({ where: { id: dto.categoryId } });
        if (!category?.isActive) throw new BadRequestException('Choose an active supplier category.');
      }
      const supplier = await tx.supplier.create({
        data: {
          categoryId: dto.categoryId,
          name: dto.name.trim(),
          legalName: dto.legalName?.trim() || null,
          contactName: dto.contactName?.trim() || null,
          email: dto.email?.trim().toLowerCase() || null,
          phone: dto.phone?.trim() || null,
          address: dto.address?.trim() || null,
          paymentTerms: dto.paymentTerms?.trim() || null,
          privateNotes: dto.privateNotes?.trim() || null,
          status: SupplierStatus.INACTIVE,
        },
      });
      await appendAudit(tx, { actorId, action: 'SUPPLIER_CREATED', targetType: 'Supplier', targetId: supplier.id, afterData: { name: supplier.name, status: supplier.status, categoryId: supplier.categoryId } });
      return supplier;
    });
  }

  async updateSupplier(id: string, dto: UpdateSupplierDto, actorId: string) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.supplier.findUnique({ where: { id } });
      if (!before) throw new NotFoundException('Supplier not found.');
      if (before.status === SupplierStatus.ARCHIVED) throw new BadRequestException('Archived suppliers cannot be edited.');
      if (dto.categoryId) {
        const category = await tx.supplierCategory.findUnique({ where: { id: dto.categoryId } });
        if (!category?.isActive) throw new BadRequestException('Choose an active supplier category.');
      }
      const data: Prisma.SupplierUpdateInput = {
        ...(dto.categoryId !== undefined ? { category: dto.categoryId ? { connect: { id: dto.categoryId } } : { disconnect: true } } : {}),
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.legalName !== undefined ? { legalName: dto.legalName.trim() || null } : {}),
        ...(dto.contactName !== undefined ? { contactName: dto.contactName.trim() || null } : {}),
        ...(dto.email !== undefined ? { email: dto.email.trim().toLowerCase() || null } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone.trim() || null } : {}),
        ...(dto.address !== undefined ? { address: dto.address.trim() || null } : {}),
        ...(dto.paymentTerms !== undefined ? { paymentTerms: dto.paymentTerms.trim() || null } : {}),
        ...(dto.privateNotes !== undefined ? { privateNotes: dto.privateNotes.trim() || null } : {}),
      };
      const updated = await tx.supplier.update({ where: { id }, data });
      await appendAudit(tx, { actorId, action: 'SUPPLIER_UPDATED', targetType: 'Supplier', targetId: id, beforeData: { name: before.name, status: before.status, categoryId: before.categoryId }, afterData: { name: updated.name, status: updated.status, categoryId: updated.categoryId } });
      return updated;
    });
  }

  async setSupplierStatus(id: string, status: SupplierStatus, reason: string, actorId: string) {
    if (status === SupplierStatus.ARCHIVED) throw new BadRequestException('Use the archival action for suppliers.');
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.supplier.findUnique({ where: { id } });
      if (!before || before.status === SupplierStatus.ARCHIVED) throw new NotFoundException('Active supplier not found.');
      const updated = await tx.supplier.update({ where: { id }, data: { status } });
      await appendAudit(tx, { actorId, action: `SUPPLIER_${status}`, targetType: 'Supplier', targetId: id, reason, beforeData: { status: before.status }, afterData: { status } });
      return updated;
    });
  }

  async archiveSupplier(id: string, reason: string, actorId: string) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.supplier.findUnique({ where: { id } });
      if (!before) throw new NotFoundException('Supplier not found.');
      if (before.status === SupplierStatus.ARCHIVED) return before;
      const updated = await tx.supplier.update({ where: { id }, data: { status: SupplierStatus.ARCHIVED } });
      await appendAudit(tx, { actorId, action: 'SUPPLIER_ARCHIVED', targetType: 'Supplier', targetId: id, reason, beforeData: { status: before.status }, afterData: { status: updated.status } });
      return updated;
    });
  }

  async createOffer(supplierId: string, dto: CreateSupplierOfferDto, actorId: string) {
    if ((dto.purchaseAmount === undefined) !== (dto.purchaseCurrencyCode === undefined)) throw new BadRequestException('Purchase amount and currency must be supplied together.');
    if (dto.purchaseAmount !== undefined && !dto.reason?.trim()) throw new BadRequestException('A reason is required when an initial purchase cost is entered.');
    return this.prisma.$transaction(async (tx) => {
      const supplier = await tx.supplier.findUnique({ where: { id: supplierId } });
      if (!supplier || supplier.status !== SupplierStatus.ACTIVE) throw new BadRequestException('An active supplier is required for an offer.');
      const variant = await tx.productVariant.findUnique({ where: { id: dto.variantId }, select: { id: true, isActive: true } });
      if (!variant?.isActive) throw new BadRequestException('Choose an active product variant.');
      const amount = dto.purchaseAmount === undefined ? null : new Prisma.Decimal(dto.purchaseAmount);
      const offer = await tx.supplierOffer.create({
        data: {
          supplierId,
          variantId: variant.id,
          supplierSku: dto.supplierSku?.trim() || null,
          customerOrderable: dto.customerOrderable ?? false,
          leadTimeDays: dto.leadTimeDays,
          purchaseAmount: amount,
          purchaseCurrencyCode: amount ? dto.purchaseCurrencyCode : null,
          purchaseUpdatedAt: amount ? new Date() : null,
        },
      });
      if (amount) {
        await tx.supplierCostHistory.create({ data: {
          offerId: offer.id, previousAmount: null, previousCurrencyCode: null, newAmount: amount,
          newCurrencyCode: dto.purchaseCurrencyCode!, source: dto.source?.trim() || 'admin-entry', actorId,
          reason: dto.reason!.trim(),
        } });
      }
      await appendAudit(tx, { actorId, action: 'SUPPLIER_OFFER_CREATED', targetType: 'SupplierOffer', targetId: offer.id, afterData: { supplierId, variantId: variant.id, hasPurchaseCost: Boolean(amount), customerOrderable: offer.customerOrderable } });
      return { ...offer, purchaseAmount: offer.purchaseAmount?.toString() ?? null };
    });
  }

  async updateOffer(supplierId: string, offerId: string, dto: { supplierSku?: string; isActive?: boolean; customerOrderable?: boolean; leadTimeDays?: number | null }, actorId: string) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.supplierOffer.findFirst({ where: { id: offerId, supplierId }, include: { supplier: true } });
      if (!before) throw new NotFoundException('Supplier offer not found.');
      if (before.supplier.status === SupplierStatus.ARCHIVED) throw new BadRequestException('Offers for an archived supplier cannot be edited.');
      if (dto.customerOrderable && before.supplier.status !== SupplierStatus.ACTIVE) throw new BadRequestException('Activate the supplier before allowing a customer orderable offer.');
      const updated = await tx.supplierOffer.update({ where: { id: offerId }, data: {
        ...(dto.supplierSku !== undefined ? { supplierSku: dto.supplierSku.trim() || null } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.customerOrderable !== undefined ? { customerOrderable: dto.customerOrderable } : {}),
        ...(dto.leadTimeDays !== undefined ? { leadTimeDays: dto.leadTimeDays } : {}),
      } });
      await appendAudit(tx, { actorId, action: 'SUPPLIER_OFFER_UPDATED', targetType: 'SupplierOffer', targetId: offerId, beforeData: { isActive: before.isActive, customerOrderable: before.customerOrderable }, afterData: { isActive: updated.isActive, customerOrderable: updated.customerOrderable } });
      return { ...updated, purchaseAmount: updated.purchaseAmount?.toString() ?? null };
    });
  }

  async changeCost(supplierId: string, offerId: string, dto: ChangeSupplierCostDto, actorId: string) {
    const amount = new Prisma.Decimal(dto.amount);
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "SupplierOffer" WHERE "id" = ${offerId} AND "supplierId" = ${supplierId} FOR UPDATE`);
      const offer = await tx.supplierOffer.findFirst({ where: { id: offerId, supplierId }, include: { supplier: true } });
      if (!offer) throw new NotFoundException('Supplier offer not found.');
      if (offer.supplier.status === SupplierStatus.ARCHIVED) throw new BadRequestException('Archived supplier costs cannot be edited.');
      const previousAmount = offer.purchaseAmount;
      const previousCurrencyCode = offer.purchaseCurrencyCode;
      if (previousAmount?.equals(amount) && previousCurrencyCode === dto.currencyCode) throw new BadRequestException('The cost and currency are unchanged; no history entry was added.');
      const entry = await tx.supplierCostHistory.create({ data: {
        offerId, previousAmount, previousCurrencyCode, newAmount: amount, newCurrencyCode: dto.currencyCode,
        source: dto.source.trim(), actorId, reason: dto.reason.trim(),
      } });
      await tx.supplierOffer.update({ where: { id: offerId }, data: { purchaseAmount: amount, purchaseCurrencyCode: dto.currencyCode, purchaseUpdatedAt: new Date() } });
      await appendAudit(tx, { actorId, action: 'SUPPLIER_COST_CHANGED', targetType: 'SupplierOffer', targetId: offerId, reason: dto.reason.trim(), beforeData: { amount: previousAmount?.toString() ?? null, currencyCode: previousCurrencyCode }, afterData: { amount: amount.toString(), currencyCode: dto.currencyCode, source: dto.source.trim(), historyId: entry.id } });
      return this.costView(entry);
    });
  }

  async listCostHistory(supplierId: string, offerId: string, page: number, pageSize: number) {
    const offer = await this.prisma.supplierOffer.findFirst({ where: { id: offerId, supplierId }, select: { id: true } });
    if (!offer) throw new NotFoundException('Supplier offer not found.');
    const [items, total] = await Promise.all([
      this.prisma.supplierCostHistory.findMany({ where: { offerId }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.supplierCostHistory.count({ where: { offerId } }),
    ]);
    return { items: items.map((item) => this.costView(item)), pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } };
  }

  async createStockSnapshot(supplierId: string, offerId: string, input: { quantity?: number | null; source: string; notes?: string; reportedAt?: string }, actorId: string) {
    return this.prisma.$transaction(async (tx) => {
      const offer = await tx.supplierOffer.findFirst({ where: { id: offerId, supplierId }, include: { supplier: true } });
      if (!offer || offer.supplier.status !== SupplierStatus.ACTIVE || !offer.isActive) throw new NotFoundException('Active supplier offer not found.');
      const snapshot = await tx.supplierStockSnapshot.create({ data: {
        offerId,
        quantity: input.quantity ?? null,
        source: input.source.trim(),
        notes: input.notes?.trim() || null,
        reportedAt: input.reportedAt ? new Date(input.reportedAt) : null,
        verificationStatus: SnapshotVerificationStatus.UNVERIFIED,
      } });
      await appendAudit(tx, { actorId, action: 'SUPPLIER_STOCK_REPORTED', targetType: 'SupplierStockSnapshot', targetId: snapshot.id, afterData: { offerId, quantity: snapshot.quantity, source: snapshot.source, verificationStatus: snapshot.verificationStatus } });
      return this.snapshotView(snapshot, null);
    });
  }

  async reviewStockSnapshot(supplierId: string, offerId: string, snapshotId: string, status: SnapshotVerificationStatus, notes: string | undefined, actorId: string) {
    if (status === SnapshotVerificationStatus.UNVERIFIED) throw new BadRequestException('A review must verify or reject the snapshot.');
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.supplierStockSnapshot.findFirst({ where: { id: snapshotId, offerId, offer: { supplierId } } });
      if (!before) throw new NotFoundException('Supplier stock snapshot not found.');
      const updated = await tx.supplierStockSnapshot.update({ where: { id: snapshotId }, data: {
        verificationStatus: status,
        verifiedAt: status === SnapshotVerificationStatus.VERIFIED ? new Date() : null,
        reviewerId: actorId,
        ...(notes !== undefined ? { notes: notes.trim() || null } : {}),
      } });
      await appendAudit(tx, { actorId, action: 'SUPPLIER_STOCK_REVIEWED', targetType: 'SupplierStockSnapshot', targetId: snapshotId, beforeData: { verificationStatus: before.verificationStatus }, afterData: { verificationStatus: status, quantity: updated.quantity } });
      return this.snapshotView(updated, null);
    });
  }

  async listStockSnapshots(supplierId: string, offerId: string, page: number, pageSize: number) {
    const offer = await this.prisma.supplierOffer.findFirst({ where: { id: offerId, supplierId }, select: { id: true } });
    if (!offer) throw new NotFoundException('Supplier offer not found.');
    const [items, total, ttlMinutes] = await Promise.all([
      this.prisma.supplierStockSnapshot.findMany({ where: { offerId }, orderBy: { receivedAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.supplierStockSnapshot.count({ where: { offerId } }),
      this.getGlobalTtl(),
    ]);
    return { items: items.map((item) => this.snapshotView(item, ttlMinutes)), pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } };
  }

  async getGlobalTtl(): Promise<number | null> {
    const policy = await this.prisma.inventoryPolicy.findUnique({ where: { id: GLOBAL_ID }, select: { supplierSnapshotTtlMinutes: true } });
    return policy?.supplierSnapshotTtlMinutes ?? null;
  }

  snapshotView(snapshot: { id: string; offerId: string; quantity: number | null; source: string; reportedAt: Date | null; receivedAt: Date; verificationStatus: SnapshotVerificationStatus; verifiedAt: Date | null; reviewerId: string | null; notes: string | null }, ttlMinutes: number | null) {
    const evaluated = snapshotFreshness(snapshot, ttlMinutes);
    const freshness = evaluated === 'UNKNOWN' && snapshot.verificationStatus === SnapshotVerificationStatus.VERIFIED && ttlMinutes === null
      ? 'TTL_UNCONFIGURED'
      : evaluated;
    return { ...snapshot, freshness, reportedAt: snapshot.reportedAt?.toISOString() ?? null, receivedAt: snapshot.receivedAt.toISOString(), verifiedAt: snapshot.verifiedAt?.toISOString() ?? null };
  }

  private costView(item: { id: string; previousAmount: Prisma.Decimal | null; previousCurrencyCode: string | null; newAmount: Prisma.Decimal; newCurrencyCode: string; source: string; actorId: string | null; reason: string; createdAt: Date }) {
    return {
      id: item.id,
      previousAmount: item.previousAmount?.toString() ?? null,
      previousCurrencyCode: item.previousCurrencyCode,
      newAmount: item.newAmount.toString(),
      newCurrencyCode: item.newCurrencyCode,
      source: item.source,
      actorId: item.actorId,
      reason: item.reason,
      createdAt: item.createdAt.toISOString(),
    };
  }
}
