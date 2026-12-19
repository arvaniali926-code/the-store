import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AfterSalesStatus, AfterSalesType, PaymentEventType, PaymentStatus, Prisma, ShippingStatus } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { LocalPaymentSimulator, SimulatorOutcome } from './payment-gateway';

const simulator = new LocalPaymentSimulator();
const paymentTransitions: Record<PaymentStatus, PaymentStatus[]> = {
  PENDING: [PaymentStatus.PROCESSING, PaymentStatus.FAILED, PaymentStatus.CANCELLED],
  PROCESSING: [PaymentStatus.SUCCEEDED, PaymentStatus.FAILED, PaymentStatus.CANCELLED],
  SUCCEEDED: [PaymentStatus.REFUNDED, PaymentStatus.PARTIALLY_REFUNDED],
  FAILED: [], CANCELLED: [], REFUNDED: [],
  PARTIALLY_REFUNDED: [PaymentStatus.REFUNDED, PaymentStatus.PARTIALLY_REFUNDED],
};
const shipmentTransitions: Record<ShippingStatus, ShippingStatus[]> = {
  NOT_SHIPPED: [ShippingStatus.PREPARING, ShippingStatus.CANCELLED],
  PREPARING: [ShippingStatus.READY_FOR_PICKUP, ShippingStatus.CANCELLED],
  READY_FOR_PICKUP: [ShippingStatus.SHIPPED, ShippingStatus.CANCELLED],
  SHIPPED: [ShippingStatus.IN_TRANSIT, ShippingStatus.DELIVERY_FAILED, ShippingStatus.RETURNED],
  IN_TRANSIT: [ShippingStatus.DELIVERED, ShippingStatus.DELIVERY_FAILED, ShippingStatus.RETURNED],
  DELIVERY_FAILED: [ShippingStatus.IN_TRANSIT, ShippingStatus.RETURNED, ShippingStatus.CANCELLED],
  DELIVERED: [ShippingStatus.RETURNED], RETURNED: [], CANCELLED: [],
};
const afterSalesTransitions: Record<AfterSalesStatus, AfterSalesStatus[]> = {
  OPEN: [AfterSalesStatus.UNDER_REVIEW, AfterSalesStatus.CLOSED],
  UNDER_REVIEW: [AfterSalesStatus.APPROVED, AfterSalesStatus.REJECTED, AfterSalesStatus.WAITING_FOR_CUSTOMER, AfterSalesStatus.IN_PROGRESS, AfterSalesStatus.CLOSED],
  APPROVED: [AfterSalesStatus.IN_PROGRESS, AfterSalesStatus.CLOSED],
  REJECTED: [AfterSalesStatus.CLOSED],
  WAITING_FOR_CUSTOMER: [AfterSalesStatus.UNDER_REVIEW, AfterSalesStatus.CLOSED],
  IN_PROGRESS: [AfterSalesStatus.WAITING_FOR_CUSTOMER, AfterSalesStatus.RESOLVED, AfterSalesStatus.CLOSED],
  RESOLVED: [AfterSalesStatus.CLOSED], CLOSED: [],
};

@Injectable()
export class CommerceService {
  constructor(private readonly prisma: PrismaService) {}

  async paymentAttempts(customerId: string, orderId: string) {
    const order = await this.prisma.customerOrder.findFirst({ where: { id: orderId, customerId }, select: { id: true } });
    if (!order) throw new NotFoundException('سفارش پیدا نشد.');
    return this.wire(await this.prisma.payment.findMany({ where: { orderId, customerId }, include: { events: { orderBy: { createdAt: 'asc' } } }, orderBy: { createdAt: 'desc' } }));
  }

  async simulatePayment(customerId: string, orderId: string, idempotencyKey: string, outcome: SimulatorOutcome) {
    if (!idempotencyKey || idempotencyKey.length > 100) throw new BadRequestException('کلید تکرار درخواست معتبر نیست.');
    const prior = await this.prisma.payment.findUnique({ where: { customerId_idempotencyKey: { customerId, idempotencyKey } }, include: { events: true } });
    if (prior) {
      if (prior.orderId !== orderId) throw new ConflictException('کلید تکرار درخواست قبلاً برای سفارش دیگری استفاده شده است.');
      return this.wire(prior);
    }
    const order = await this.prisma.customerOrder.findFirst({ where: { id: orderId, customerId } });
    if (!order) throw new NotFoundException('سفارش پیدا نشد.');
    if (order.status !== 'PENDING' || order.reservationReleasedAt || order.reservationExpiresAt <= new Date()) throw new ConflictException('مهلت رزرو سفارش پایان یافته یا سفارش قابل پرداخت نیست.');
    const payment = await this.prisma.$transaction(async (tx) => {
      const created = await tx.payment.create({ data: {
        orderId, customerId, provider: simulator.providerName, status: PaymentStatus.PENDING,
        amountMinor: order.totalRial, currencyCode: order.currencyCode, idempotencyKey,
        providerReference: `SIM-${randomUUID()}`,
        events: { create: { eventType: PaymentEventType.CREATED, fromStatus: null, toStatus: PaymentStatus.PENDING, idempotencyKey: `${idempotencyKey}:created` } },
      } });
      const result = await simulator.process({ paymentId: created.id, amountMinor: created.amountMinor, currencyCode: created.currencyCode, idempotencyKey }, outcome);
      if (created.amountMinor !== order.totalRial || created.currencyCode !== order.currencyCode) throw new ConflictException('مبلغ یا واحد پول پرداخت با سفارش مطابقت ندارد.');
      const nextStatus = result.outcome === 'SUCCESS' ? PaymentStatus.SUCCEEDED : result.outcome === 'CANCEL' ? PaymentStatus.CANCELLED : PaymentStatus.FAILED;
      if (!paymentTransitions[PaymentStatus.PROCESSING].includes(nextStatus)) throw new ConflictException('انتقال وضعیت پرداخت مجاز نیست.');
      const eventType = nextStatus as unknown as PaymentEventType;
      await tx.payment.update({ where: { id: created.id }, data: {
        status: nextStatus,
        providerReference: result.providerReference,
        ...(nextStatus === PaymentStatus.SUCCEEDED ? { confirmedAt: new Date() } : {}),
        ...(nextStatus === PaymentStatus.FAILED ? { failedAt: new Date(), failureCode: result.safeErrorCode ?? 'SIMULATED_FAILURE' } : {}),
        events: { create: [
          { eventType: PaymentEventType.PROCESSING, fromStatus: PaymentStatus.PENDING, toStatus: PaymentStatus.PROCESSING, idempotencyKey: `${idempotencyKey}:processing` },
          { eventType, fromStatus: PaymentStatus.PROCESSING, toStatus: nextStatus, idempotencyKey: `${idempotencyKey}:${nextStatus.toLowerCase()}`, ...(result.safeErrorCode ? { errorCode: result.safeErrorCode } : {}) },
        ] },
      } });
      if (nextStatus === PaymentStatus.SUCCEEDED) {
        const transitioned = await tx.customerOrder.updateMany({
          where: { id: orderId, customerId, status: 'PENDING', reservationReleasedAt: null, reservationExpiresAt: { gt: new Date() } },
          data: { status: 'CONFIRMED' },
        });
        if (transitioned.count !== 1) throw new ConflictException('سفارش در این زمان قابل تأیید پرداخت نیست.');
        await tx.customerOrderEvent.create({ data: { orderId, actorCustomerId: customerId, eventType: 'PAYMENT_CONFIRMED', fromStatus: 'PENDING', toStatus: 'CONFIRMED', reason: 'Local payment simulator reported success; no real funds were transferred.' } });
      }
      return tx.payment.findUniqueOrThrow({ where: { id: created.id }, include: { events: { orderBy: { createdAt: 'asc' } } } });
    }).catch(async (error: unknown) => {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const duplicate = await this.prisma.payment.findUnique({ where: { customerId_idempotencyKey: { customerId, idempotencyKey } }, include: { events: true } });
        if (duplicate) return duplicate;
      }
      throw error;
    });
    return this.wire(payment);
  }

  async refund(paymentId: string, amountMinor: bigint, key: string, adminId: string) {
    if (amountMinor <= 0n || !key || key.length > 100) throw new BadRequestException('مبلغ یا کلید بازپرداخت معتبر نیست.');
    const result = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw<Array<{ id: string }>>`SELECT "id" FROM "Payment" WHERE "id" = ${paymentId}::uuid FOR UPDATE`;
      const payment = await tx.payment.findUnique({ where: { id: paymentId }, include: { events: true } });
      if (!payment) throw new NotFoundException('پرداخت پیدا نشد.');
      if (payment.events.some((event) => event.idempotencyKey === `refund:${key}`)) return payment;
      if (!([PaymentStatus.SUCCEEDED, PaymentStatus.PARTIALLY_REFUNDED] as PaymentStatus[]).includes(payment.status)) throw new ConflictException('این پرداخت قابل بازپرداخت نیست.');
      if (payment.refundedMinor + amountMinor > payment.amountMinor) throw new BadRequestException('مبلغ بازپرداخت از مبلغ پرداخت بیشتر است.');
      const status = payment.refundedMinor + amountMinor === payment.amountMinor ? PaymentStatus.REFUNDED : PaymentStatus.PARTIALLY_REFUNDED;
      if (!paymentTransitions[payment.status].includes(status)) throw new ConflictException('انتقال وضعیت پرداخت مجاز نیست.');
      await tx.payment.update({ where: { id: paymentId }, data: {
        status, refundedMinor: { increment: amountMinor }, refundedAt: new Date(),
        events: { create: { eventType: status as unknown as PaymentEventType, fromStatus: payment.status, toStatus: status, amountMinor, idempotencyKey: `refund:${key}`, errorCode: undefined } },
      } });
      await tx.auditEvent.create({ data: { actorId: adminId, action: 'PAYMENT_REFUND_SIMULATED', targetType: 'Payment', targetId: paymentId, afterData: { amountMinor: amountMinor.toString(), simulated: true } } });
      return tx.payment.findUniqueOrThrow({ where: { id: paymentId }, include: { events: { orderBy: { createdAt: 'asc' } } } });
    });
    return this.wire(result);
  }

  async createShipment(adminId: string, input: { orderId: string; methodId: string; idempotencyKey: string }) {
    const existing = await this.prisma.shipment.findUnique({ where: { orderId_idempotencyKey: { orderId: input.orderId, idempotencyKey: input.idempotencyKey } }, include: { events: true } });
    if (existing) {
      if (existing.shippingMethodId !== input.methodId) throw new ConflictException('کلید تکرار درخواست قبلاً برای روش ارسال دیگری استفاده شده است.');
      return this.wire(existing);
    }
    const order = await this.prisma.customerOrder.findUnique({ where: { id: input.orderId }, include: { address: true } });
    if (!order) throw new NotFoundException('سفارش پیدا نشد.');
    if (order.status !== 'CONFIRMED') throw new ConflictException('ارسال فقط برای سفارش پرداخت‌شده/تأییدشده قابل ایجاد است.');
    const method = await this.prisma.shippingMethod.findUnique({ where: { id: input.methodId } });
    if (!method?.isActive) throw new NotFoundException('روش ارسال فعال پیدا نشد.');
    const result = await this.prisma.$transaction(async (tx) => {
      const shipment = await tx.shipment.create({ data: {
        orderId: input.orderId, shippingMethodId: method.id, carrierLabel: method.carrierLabel, feeMinor: method.feeMinor, currencyCode: method.currencyCode,
        recipientSnapshot: order.addressSnapshot as Prisma.InputJsonValue, idempotencyKey: input.idempotencyKey,
        events: { create: { fromStatus: null, toStatus: ShippingStatus.NOT_SHIPPED, note: 'Shipment record created', actorAdminId: adminId } },
      }, include: { events: { orderBy: { createdAt: 'asc' } } } });
      await tx.auditEvent.create({ data: { actorId: adminId, action: 'SHIPMENT_CREATED', targetType: 'Shipment', targetId: shipment.id, afterData: { orderId: input.orderId, methodCode: method.code } } });
      return shipment;
    });
    return this.wire(result);
  }

  async transitionShipment(adminId: string, shipmentId: string, status: ShippingStatus, trackingCode?: string, note?: string) {
    return this.prisma.$transaction(async (tx) => {
      const shipment = await tx.shipment.findUnique({ where: { id: shipmentId }, include: { events: true } });
      if (!shipment) throw new NotFoundException('بسته پیدا نشد.');
      if (!shipmentTransitions[shipment.status].includes(status)) throw new ConflictException(`انتقال ارسال از ${shipment.status} به ${status} مجاز نیست.`);
      if (status === ShippingStatus.SHIPPED && !trackingCode?.trim()) throw new BadRequestException('برای ارسال‌شده، کد رهگیری لازم است.');
      const changed = await tx.shipment.updateMany({ where: { id: shipmentId, status: shipment.status }, data: { status, ...(trackingCode ? { trackingCode: trackingCode.trim() } : {}), ...(status === ShippingStatus.SHIPPED ? { shippedAt: new Date() } : {}), ...(status === ShippingStatus.DELIVERED ? { deliveredAt: new Date() } : {}) } });
      if (changed.count !== 1) throw new ConflictException('وضعیت بسته هم‌زمان تغییر کرده است.');
      await tx.shipmentEvent.create({ data: { shipmentId, fromStatus: shipment.status, toStatus: status, actorAdminId: adminId, note: this.safeText(note) } });
      await tx.auditEvent.create({ data: { actorId: adminId, action: 'SHIPMENT_STATUS_CHANGED', targetType: 'Shipment', targetId: shipmentId, beforeData: { status: shipment.status }, afterData: { status } } });
      return tx.shipment.findUniqueOrThrow({ where: { id: shipmentId }, include: { events: { orderBy: { createdAt: 'asc' } } } });
    });
  }

  async customerShipments(customerId: string, orderId: string) {
    const order = await this.prisma.customerOrder.findFirst({ where: { id: orderId, customerId }, select: { id: true } });
    if (!order) throw new NotFoundException('سفارش پیدا نشد.');
    return this.wire(await this.prisma.shipment.findMany({ where: { orderId }, include: { shippingMethod: true, events: { orderBy: { createdAt: 'asc' } } }, orderBy: { createdAt: 'asc' } }));
  }

  async openCase(customerId: string, data: { orderId: string; type: AfterSalesType; reason: string; description: string; idempotencyKey: string; evidenceUrls?: string[] }) {
    if (data.reason.length > 120 || data.description.length > 4000 || data.evidenceUrls?.some((url) => !url.startsWith('/uploads/'))) throw new BadRequestException('اطلاعات درخواست معتبر نیست.');
    const existing = await this.prisma.afterSalesCase.findUnique({ where: { customerId_idempotencyKey: { customerId, idempotencyKey: data.idempotencyKey } }, include: { activities: true } });
    if (existing) {
      if (existing.orderId !== data.orderId) throw new ConflictException('کلید تکرار درخواست قبلاً برای سفارش دیگری استفاده شده است.');
      return existing;
    }
    const order = await this.prisma.customerOrder.findFirst({ where: { id: data.orderId, customerId }, select: { id: true } });
    if (!order) throw new NotFoundException('سفارش پیدا نشد.');
    return this.prisma.afterSalesCase.create({ data: {
      orderId: data.orderId, customerId, type: data.type, reason: data.reason, description: data.description,
      idempotencyKey: data.idempotencyKey, evidenceUrls: data.evidenceUrls ? data.evidenceUrls as Prisma.InputJsonValue : Prisma.JsonNull,
      activities: { create: { fromStatus: null, toStatus: AfterSalesStatus.OPEN, actorType: 'CUSTOMER', actorId: customerId, message: data.description } },
    }, include: { activities: { where: { internal: false }, orderBy: { createdAt: 'asc' } } } });
  }

  async customerCases(customerId: string) {
    return this.prisma.afterSalesCase.findMany({ where: { customerId }, include: { activities: { where: { internal: false }, orderBy: { createdAt: 'asc' } } }, orderBy: { createdAt: 'desc' } });
  }

  async adminCases(filters: { q?: string; status?: AfterSalesStatus; type?: AfterSalesType; page: number; pageSize: number } = { page: 1, pageSize: 25 }) {
    const where: Prisma.AfterSalesCaseWhereInput = { ...(filters.status ? { status: filters.status } : {}), ...(filters.type ? { type: filters.type } : {}), ...(filters.q ? { OR: [{ reason: { contains: filters.q, mode: 'insensitive' } }, { description: { contains: filters.q, mode: 'insensitive' } }, { order: { orderNumber: { contains: filters.q, mode: 'insensitive' } } }, { customer: { email: { contains: filters.q, mode: 'insensitive' } } }, { customer: { fullName: { contains: filters.q, mode: 'insensitive' } } }] } : {}) };
    const [items, total] = await Promise.all([this.prisma.afterSalesCase.findMany({ where, select: { id: true, type: true, status: true, reason: true, description: true, createdAt: true, updatedAt: true, order: { select: { orderNumber: true } }, customer: { select: { email: true, fullName: true } }, activities: { select: { id: true, fromStatus: true, toStatus: true, message: true, internal: true, actorType: true, createdAt: true }, orderBy: { createdAt: 'asc' } } }, orderBy: { createdAt: 'asc' }, skip: (filters.page - 1) * filters.pageSize, take: filters.pageSize }), this.prisma.afterSalesCase.count({ where })]);
    return { items: this.wire(items), pagination: { page: filters.page, pageSize: filters.pageSize, total, totalPages: Math.ceil(total / filters.pageSize) } };
  }

  async updateCase(adminId: string, caseId: string, status?: AfterSalesStatus, message?: string, internal = false) {
    return this.prisma.$transaction(async (tx) => {
      const item = await tx.afterSalesCase.findUnique({ where: { id: caseId } });
      if (!item) throw new NotFoundException('درخواست پیدا نشد.');
      if (status && status !== item.status && !afterSalesTransitions[item.status].includes(status)) throw new ConflictException('تغییر وضعیت درخواست مجاز نیست.');
      if (!status && !message?.trim()) throw new BadRequestException('پاسخ نمی‌تواند خالی باشد.');
      if (status && status !== item.status) {
        const changed = await tx.afterSalesCase.updateMany({ where: { id: caseId, status: item.status }, data: { status } });
        if (changed.count !== 1) throw new ConflictException('وضعیت درخواست هم‌زمان تغییر کرده است.');
      }
      await tx.afterSalesActivity.create({ data: { caseId, fromStatus: status && status !== item.status ? item.status : null, toStatus: status ?? null, message: this.safeText(message) ?? '', internal, actorType: 'ADMIN', actorId: adminId } });
      await tx.auditEvent.create({ data: { actorId: adminId, action: 'AFTER_SALES_UPDATED', targetType: 'AfterSalesCase', targetId: caseId, beforeData: { status: item.status }, afterData: { status: status ?? item.status, internal } } });
      return tx.afterSalesCase.findUniqueOrThrow({ where: { id: caseId }, include: { activities: { orderBy: { createdAt: 'asc' } } } });
    });
  }

  async shippingMethods() { return this.wire(await this.prisma.shippingMethod.findMany({ orderBy: { name: 'asc' } })); }
  async createShippingMethod(adminId: string, input: { code: string; name: string; carrierLabel: string; feeMinor: bigint }) {
    const result = await this.prisma.$transaction(async (tx) => {
      const method = await tx.shippingMethod.create({ data: { ...input, currencyCode: 'IRR' } });
      await tx.auditEvent.create({ data: { actorId: adminId, action: 'SHIPPING_METHOD_CREATED', targetType: 'ShippingMethod', targetId: method.id, afterData: { code: method.code, feeMinor: method.feeMinor.toString(), currencyCode: method.currencyCode } } });
      return method;
    });
    return this.wire(result);
  }
  async updateShippingMethod(adminId: string, id: string, input: { name?: string; carrierLabel?: string; feeMinor?: bigint; isActive?: boolean }) {
    const result = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.shippingMethod.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException('روش ارسال پیدا نشد.');
      const updated = await tx.shippingMethod.update({ where: { id }, data: input });
      await tx.auditEvent.create({ data: { actorId: adminId, action: 'SHIPPING_METHOD_UPDATED', targetType: 'ShippingMethod', targetId: id, beforeData: { name: existing.name, carrierLabel: existing.carrierLabel, feeMinor: existing.feeMinor.toString(), isActive: existing.isActive }, afterData: { name: updated.name, carrierLabel: updated.carrierLabel, feeMinor: updated.feeMinor.toString(), isActive: updated.isActive } } });
      return updated;
    });
    return this.wire(result);
  }
  async readyToShip() {
    return this.wire(await this.prisma.customerOrder.findMany({ where: { status: 'CONFIRMED', shipments: { none: {} } }, select: { id: true, orderNumber: true, createdAt: true, totalRial: true, currencyCode: true, customer: { select: { fullName: true } } }, orderBy: { createdAt: 'asc' }, take: 100 }));
  }

  async shipments(filters: { q?: string; status?: ShippingStatus; page: number; pageSize: number } = { page: 1, pageSize: 25 }) {
    const where: Prisma.ShipmentWhereInput = { ...(filters.status ? { status: filters.status } : {}), ...(filters.q ? { OR: [{ trackingCode: { contains: filters.q, mode: 'insensitive' } }, { order: { orderNumber: { contains: filters.q, mode: 'insensitive' } } }] } : {}) };
    const [items, total] = await Promise.all([this.prisma.shipment.findMany({ where, select: { id: true, orderId: true, status: true, carrierLabel: true, feeMinor: true, currencyCode: true, trackingCode: true, createdAt: true, shippedAt: true, deliveredAt: true, order: { select: { orderNumber: true } }, shippingMethod: { select: { name: true, code: true } }, events: { select: { id: true, fromStatus: true, toStatus: true, note: true, createdAt: true }, orderBy: { createdAt: 'asc' } } }, orderBy: { createdAt: 'desc' }, skip: (filters.page - 1) * filters.pageSize, take: filters.pageSize }), this.prisma.shipment.count({ where })]);
    return { items: this.wire(items), pagination: { page: filters.page, pageSize: filters.pageSize, total, totalPages: Math.ceil(total / filters.pageSize) } };
  }
  async payments() { return this.wire(await this.prisma.payment.findMany({ select: { id: true, status: true, amountMinor: true, refundedMinor: true, currencyCode: true, provider: true, failureCode: true, createdAt: true, confirmedAt: true, failedAt: true, order: { select: { orderNumber: true } }, events: { select: { id: true, eventType: true, fromStatus: true, toStatus: true, amountMinor: true, errorCode: true, createdAt: true }, orderBy: { createdAt: 'asc' } } }, orderBy: { createdAt: 'desc' } })); }

  private wire(value: unknown): any {
    if (typeof value === 'bigint') return value.toString();
    if (value instanceof Date) return value.toISOString();
    if (Array.isArray(value)) return value.map((entry) => this.wire(entry));
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, this.wire(entry)]));
    return value;
  }

  private safeText(input?: string) { return input ? Array.from(input).filter((char) => char === '\n' || char.charCodeAt(0) >= 32).join('').slice(0, 4000) : undefined; }
}
