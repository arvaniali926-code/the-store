import { Injectable, Optional } from '@nestjs/common';
import { CustomerOrderStatus, PaymentStatus, Prisma, ShippingStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { InventoryService } from '../inventory/inventory.service';

function jsonSafe<T>(value: T): T { return JSON.parse(JSON.stringify(value, (_key, item) => typeof item === 'bigint' ? item.toString() : item)) as T; }

@Injectable()
export class AdminOpsService {
  constructor(private readonly prisma: PrismaService, @Optional() private readonly inventory?: InventoryService) {}

  async dashboard(from: Date, to: Date) {
    const date = { gte: from, lte: to };
    const periodMs = to.getTime() - from.getTime() + 1;
    const previousFrom = new Date(from.getTime() - periodMs);
    const previousTo = new Date(from.getTime() - 1);
    const [orders, payments, refunds, products, inventory, suppliers, inventoryPolicy, pendingShipments, openCases, sales, activity, chart] = await Promise.all([
      this.prisma.customerOrder.groupBy({ by: ['status'], where: { createdAt: date }, _count: { _all: true } }),
      this.prisma.payment.groupBy({ by: ['status'], where: { createdAt: date }, _count: { _all: true }, _sum: { amountMinor: true } }),
      this.prisma.$queryRaw<Array<{ currencyCode: string; count: number; amountMinor: string }>>`SELECT p."currencyCode", count(*)::int AS count, COALESCE(sum(e."amountMinor"), 0)::text AS "amountMinor" FROM "PaymentEvent" e JOIN "Payment" p ON p.id = e."paymentId" WHERE e."eventType" IN ('REFUNDED', 'PARTIALLY_REFUNDED') AND e."createdAt" >= ${from} AND e."createdAt" <= ${to} GROUP BY p."currencyCode" ORDER BY p."currencyCode"`,
      this.prisma.product.groupBy({ by: ['publicationStatus'], _count: { _all: true } }),
      this.prisma.inventoryBalance.aggregate({ _count: { _all: true }, _sum: { onHand: true, reserved: true, quarantined: true } }),
      this.prisma.supplierStockSnapshot.findMany({ distinct: ['offerId'], orderBy: [{ offerId: 'asc' }, { receivedAt: 'desc' }], select: { receivedAt: true, verificationStatus: true } }),
      this.prisma.inventoryPolicy.findUnique({ where: { id: 'global' }, select: { supplierSnapshotTtlMinutes: true } }),
      this.prisma.shipment.count({ where: { status: { in: ['PREPARING', 'READY_FOR_PICKUP', 'SHIPPED', 'IN_TRANSIT'] } } }),
      this.prisma.afterSalesCase.count({ where: { status: { in: ['OPEN', 'UNDER_REVIEW', 'WAITING_FOR_CUSTOMER', 'IN_PROGRESS'] } } }),
      this.prisma.payment.findMany({ where: { status: { in: ['SUCCEEDED', 'PARTIALLY_REFUNDED', 'REFUNDED'] }, confirmedAt: date }, select: { confirmedAt: true, amountMinor: true, currencyCode: true, orderId: true } }),
      this.prisma.auditEvent.findMany({ orderBy: { createdAt: 'desc' }, take: 12, select: { id: true, action: true, targetType: true, targetId: true, createdAt: true } }),
      this.prisma.$queryRaw<Array<{ day: Date; currencyCode: string; orders: number; sales: string }>>`SELECT date_trunc('day', "confirmedAt") AS day, "currencyCode", count(DISTINCT "orderId")::int AS orders, COALESCE(sum("amountMinor"), 0)::text AS sales FROM "Payment" WHERE status IN ('SUCCEEDED', 'PARTIALLY_REFUNDED', 'REFUNDED') AND "confirmedAt" >= ${from} AND "confirmedAt" <= ${to} GROUP BY day, "currencyCode" ORDER BY day ASC`,
    ]);
    const inventoryAlerts = this.inventory ? await this.inventory.listAlerts({ page: 1, pageSize: 5 }) : null;
    const [previousSales, categories] = await Promise.all([
      this.prisma.payment.groupBy({ by: ['currencyCode'], where: { status: { in: ['SUCCEEDED', 'PARTIALLY_REFUNDED', 'REFUNDED'] }, confirmedAt: { gte: previousFrom, lte: previousTo } }, _count: { _all: true }, _sum: { amountMinor: true } }),
      this.prisma.category.findMany({ where: { isActive: true }, select: { id: true, name: true, _count: { select: { products: true } } }, orderBy: { name: 'asc' } }),
    ]);
    const salesByCurrency = sales.reduce<Record<string, string>>((totals, item) => { totals[item.currencyCode] = (BigInt(totals[item.currencyCode] ?? '0') + item.amountMinor).toString(); return totals; }, {});
    return { range: { from: from.toISOString(), to: to.toISOString() }, orders: orders.map(x => ({ status: x.status, count: x._count._all })), payments: payments.map(x => ({ status: x.status, count: x._count._all, amountMinor: x._sum.amountMinor?.toString() ?? '0' })), refunds: refunds.map(x => ({ count: x.count, amountMinor: x.amountMinor, currencyCode: x.currencyCode })), products: products.map(x => ({ status: x.publicationStatus, count: x._count._all })), inventory: { variants: inventory._count._all, onHand: inventory._sum.onHand ?? 0, reserved: inventory._sum.reserved ?? 0, quarantined: inventory._sum.quarantined ?? 0 }, supplierStock: { offersWithSnapshot: suppliers.length, stale: inventoryPolicy?.supplierSnapshotTtlMinutes == null ? null : suppliers.filter(x => Date.now() - x.receivedAt.getTime() > inventoryPolicy.supplierSnapshotTtlMinutes! * 60 * 1000).length, unverified: suppliers.filter(x => x.verificationStatus === 'UNVERIFIED').length }, pendingShipments, openAfterSales: openCases, inventoryAlerts: inventoryAlerts ? { total: inventoryAlerts.pagination.total, items: inventoryAlerts.items } : null, confirmedSalesByCurrency: salesByCurrency, comparison: previousSales.length ? { from: previousFrom.toISOString(), to: previousTo.toISOString(), confirmedSalesByCurrency: Object.fromEntries(previousSales.map(x => [x.currencyCode, x._sum.amountMinor?.toString() ?? '0'])) } : null, categories: categories.map(x => ({ id: x.id, name: x.name, products: x._count.products })), chart: chart.map(point => ({ day: point.day.toISOString(), currencyCode: point.currencyCode, orders: point.orders, salesMinor: point.sales })), activity };
  }

  async orders(q: string, status: CustomerOrderStatus | undefined, page: number, pageSize: number, filters: { paymentStatus?: PaymentStatus; shipmentStatus?: ShippingStatus; from?: Date; to?: Date } = {}) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(q);
    const where: Prisma.CustomerOrderWhereInput = { ...(status ? { status } : {}), ...(filters.from || filters.to ? { createdAt: { ...(filters.from ? { gte: filters.from } : {}), ...(filters.to ? { lte: filters.to } : {}) } } : {}), ...(filters.paymentStatus ? { payments: { some: { status: filters.paymentStatus } } } : {}), ...(filters.shipmentStatus ? { shipments: { some: { status: filters.shipmentStatus } } } : {}), ...(q ? { OR: [...(isUuid ? [{ id: q }] : []), { orderNumber: { contains: q, mode: 'insensitive' } }, { customer: { email: { contains: q, mode: 'insensitive' } } }, { customer: { fullName: { contains: q, mode: 'insensitive' } } }] } : {}) };
    const [items, total] = await Promise.all([this.prisma.customerOrder.findMany({ where, include: { items: true, events: { orderBy: { createdAt: 'asc' } }, payments: { select: { id: true, status: true, amountMinor: true, refundedMinor: true, currencyCode: true, provider: true, failureCode: true, createdAt: true, confirmedAt: true, failedAt: true, events: { select: { id: true, eventType: true, fromStatus: true, toStatus: true, amountMinor: true, errorCode: true, createdAt: true }, orderBy: { createdAt: 'asc' } } } }, shipments: { include: { events: { orderBy: { createdAt: 'asc' } } } }, customer: { select: { id: true, email: true, fullName: true } } }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }), this.prisma.customerOrder.count({ where })]);
    return jsonSafe({ items, page, pageSize, total, pages: Math.ceil(total / pageSize) });
  }

  async customers(q: string, page: number, pageSize: number) {
    const where = q ? { OR: [{ email: { contains: q, mode: 'insensitive' as const } }, { fullName: { contains: q, mode: 'insensitive' as const } }, { phone: { contains: q, mode: 'insensitive' as const } }] } : {};
    const [items, total] = await Promise.all([this.prisma.customer.findMany({ where, select: { id: true, email: true, fullName: true, phone: true, createdAt: true, updatedAt: true, orders: { select: { id: true, orderNumber: true, status: true, currencyCode: true, totalRial: true, createdAt: true, payments: { where: { status: 'SUCCEEDED' }, select: { amountMinor: true, currencyCode: true } } }, orderBy: { createdAt: 'desc' }, take: 10 } }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }), this.prisma.customer.count({ where })]);
    const confirmedTotals = items.length ? await this.prisma.payment.groupBy({ by: ['customerId', 'currencyCode'], where: { customerId: { in: items.map(item => item.id) }, status: { in: ['SUCCEEDED', 'PARTIALLY_REFUNDED', 'REFUNDED'] } }, _sum: { amountMinor: true, refundedMinor: true } }) : [];
    const spendMap = new Map<string, Array<{ currencyCode: string; amountMinor: string }>>();
    for (const row of confirmedTotals) spendMap.set(row.customerId, [...(spendMap.get(row.customerId) ?? []), { currencyCode: row.currencyCode, amountMinor: ((row._sum.amountMinor ?? 0n) - (row._sum.refundedMinor ?? 0n)).toString() }]);
    return jsonSafe({ items: items.map(item => ({ ...item, confirmedSpend: spendMap.get(item.id) ?? [] })), page, pageSize, total, pages: Math.ceil(total / pageSize) });
  }

  async customerOrders(customerId: string, page: number, pageSize: number) {
    const [customer, items, total] = await Promise.all([
      this.prisma.customer.findUnique({ where: { id: customerId }, select: { id: true, email: true, fullName: true, phone: true, createdAt: true, updatedAt: true } }),
      this.prisma.customerOrder.findMany({ where: { customerId }, select: { id: true, orderNumber: true, status: true, currencyCode: true, totalRial: true, addressSnapshot: true, createdAt: true, reservationExpiresAt: true, reservationReleasedAt: true, items: true, events: { orderBy: { createdAt: 'asc' } }, payments: { select: { status: true, amountMinor: true, refundedMinor: true, currencyCode: true, events: { select: { eventType: true, amountMinor: true, createdAt: true }, orderBy: { createdAt: 'asc' } } } }, shipments: { select: { status: true, trackingCode: true, events: { select: { toStatus: true, createdAt: true }, orderBy: { createdAt: 'asc' } } } } }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.customerOrder.count({ where: { customerId } }),
    ]);
    return jsonSafe({ customer, items, page, pageSize, total, pages: Math.ceil(total / pageSize) });
  }
}
