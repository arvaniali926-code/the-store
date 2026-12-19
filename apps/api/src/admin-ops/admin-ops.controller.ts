import { BadRequestException, Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query, Req, UseGuards } from '@nestjs/common';
import { AdminRole, CustomerOrderStatus, PaymentStatus, ShippingStatus } from '@prisma/client';
import { AdminSessionGuard } from '../common/admin-session.guard';
import { AdminCsrfGuard } from '../common/csrf.guard';
import { RequireRoles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { AdminOpsService } from './admin-ops.service';
import { CustomerService } from '../customers/customer.service';
import { AdminCancelOrderDto } from './admin-ops.dto';
import { RequestWithAdmin } from '../common/request-with-admin';

const OPS_READ = [AdminRole.OWNER, AdminRole.ADMIN, AdminRole.STORE_ADMIN, AdminRole.ORDER_MANAGER, AdminRole.SUPPORT_AGENT, AdminRole.FINANCE_MANAGER, AdminRole.CATALOG_VIEWER, AdminRole.CATALOG_EDITOR, AdminRole.CATALOG_PRICE_MANAGER, AdminRole.CATALOG_PUBLISHER, AdminRole.INVENTORY_VIEWER, AdminRole.INVENTORY_MANAGER, AdminRole.SUPPLIER_MANAGER];
const ORDER_READ = [AdminRole.OWNER, AdminRole.ADMIN, AdminRole.STORE_ADMIN, AdminRole.ORDER_MANAGER, AdminRole.SUPPORT_AGENT];
const CUSTOMER_READ = [AdminRole.OWNER, AdminRole.ADMIN, AdminRole.STORE_ADMIN, AdminRole.ORDER_MANAGER, AdminRole.SUPPORT_AGENT];
function int(value: string | undefined, fallback: number, max: number) { if (!value) return fallback; if (!/^\d+$/.test(value)) throw new BadRequestException('Pagination must use whole numbers.'); const n = Number(value); if (!Number.isSafeInteger(n) || n < 1 || n > max) throw new BadRequestException(`Value must be between 1 and ${max}.`); return n; }
@Controller('admin/operations')
@UseGuards(AdminSessionGuard, AdminCsrfGuard, RolesGuard)
@RequireRoles(...OPS_READ)
export class AdminOpsController {
  constructor(private readonly operations: AdminOpsService, private readonly customerService: CustomerService) {}
  @Get('dashboard')
  @RequireRoles(AdminRole.OWNER, AdminRole.ADMIN, AdminRole.STORE_ADMIN)
  dashboard(@Query('from') from?: string, @Query('to') to?: string) {
    const end = to ? new Date(to) : new Date(); const start = from ? new Date(from) : new Date(end.getTime() - 29 * 86400000);
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || start > end || end.getTime() - start.getTime() > 366 * 86400000) throw new BadRequestException('Date range must be valid and no longer than 366 days.');
    return this.operations.dashboard(start, end);
  }
  @Get('orders')
  @RequireRoles(...ORDER_READ)
  orders(@Query('q') q = '', @Query('status') status = '', @Query('paymentStatus') paymentStatus = '', @Query('shipmentStatus') shipmentStatus = '', @Query('from') from?: string, @Query('to') to?: string, @Query('page') rawPage?: string, @Query('pageSize') rawSize?: string) {
    if (q.length > 120 || status.length > 32) throw new BadRequestException('Search and status filters are too long.');
    if (status && !Object.values(CustomerOrderStatus).includes(status as CustomerOrderStatus)) throw new BadRequestException('Unknown order status.');
    if (paymentStatus && !Object.values(PaymentStatus).includes(paymentStatus as PaymentStatus)) throw new BadRequestException('Unknown payment status.');
    if (shipmentStatus && !Object.values(ShippingStatus).includes(shipmentStatus as ShippingStatus)) throw new BadRequestException('Unknown shipment status.');
    const start = from ? new Date(from) : undefined; const end = to ? new Date(to) : undefined;
    if (start && !Number.isFinite(start.getTime()) || end && !Number.isFinite(end.getTime()) || start && end && (start > end || end.getTime() - start.getTime() > 366 * 86400000)) throw new BadRequestException('Order date range must be valid and no longer than 366 days.');
    return this.operations.orders(q.trim(), status as CustomerOrderStatus || undefined, int(rawPage, 1, 100000), int(rawSize, 25, 100), { paymentStatus: paymentStatus as PaymentStatus || undefined, shipmentStatus: shipmentStatus as ShippingStatus || undefined, from: start, to: end });
  }
  @Patch('orders/:id/cancel')
  @RequireRoles(AdminRole.OWNER, AdminRole.ADMIN, AdminRole.STORE_ADMIN, AdminRole.ORDER_MANAGER)
  cancelPendingOrder(@Req() request: RequestWithAdmin, @Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: AdminCancelOrderDto) {
    return this.customerService.adminCancelOrder(request.admin!.userId, id, dto.reason);
  }
  @Get('customers/:id/orders')
  @RequireRoles(...CUSTOMER_READ)
  customerOrders(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Query('page') rawPage?: string, @Query('pageSize') rawSize?: string) {
    return this.operations.customerOrders(id, int(rawPage, 1, 100000), int(rawSize, 25, 100));
  }
  @Get('customers')
  @RequireRoles(...CUSTOMER_READ)
  customers(@Query('q') q = '', @Query('page') rawPage?: string, @Query('pageSize') rawSize?: string) {
    if (q.length > 120) throw new BadRequestException('Search is too long.');
    return this.operations.customers(q.trim(), int(rawPage, 1, 100000), int(rawSize, 25, 100));
  }
}
