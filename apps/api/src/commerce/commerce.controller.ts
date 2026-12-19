import { BadRequestException, Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, Req, UseGuards, ForbiddenException } from '@nestjs/common';
import { AdminRole, AfterSalesStatus, AfterSalesType, ShippingStatus } from '@prisma/client';
import { AdminSessionGuard } from '../common/admin-session.guard';
import { AdminCsrfGuard } from '../common/csrf.guard';
import { RequireRoles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { RequestWithAdmin } from '../common/request-with-admin';
import { CustomerCsrfGuard } from '../customers/customer-csrf.guard';
import { CustomerGuard } from '../customers/customer.guard';
import { ChangeShipmentDto, CreateAfterSalesDto, CreateShipmentDto, RefundDto, SimulatePaymentDto, ShippingMethodDto, UpdateAfterSalesDto, UpdateShippingMethodDto } from './commerce.dto';
import { CommerceService } from './commerce.service';

@Controller('customer')
@UseGuards(CustomerGuard, CustomerCsrfGuard)
export class CustomerCommerceController {
  constructor(private readonly commerce: CommerceService) {}
  @Get('orders/:orderId/payments') payments(@Req() req: any, @Param('orderId', new ParseUUIDPipe({ version: '4' })) orderId: string) { return this.commerce.paymentAttempts(req.customer.id, orderId); }
  @Post('orders/:orderId/payments/simulate') simulate(@Req() req: any, @Param('orderId', new ParseUUIDPipe({ version: '4' })) orderId: string, @Body() dto: SimulatePaymentDto) {
    if (process.env.NODE_ENV === 'production') throw new ForbiddenException('The local payment simulator is disabled in production.');
    return this.commerce.simulatePayment(req.customer.id, orderId, dto.idempotencyKey, dto.outcome);
  }
  @Get('orders/:orderId/shipments') shipments(@Req() req: any, @Param('orderId', new ParseUUIDPipe({ version: '4' })) orderId: string) { return this.commerce.customerShipments(req.customer.id, orderId); }
  @Get('after-sales') cases(@Req() req: any) { return this.commerce.customerCases(req.customer.id); }
  @Post('after-sales') createCase(@Req() req: any, @Body() dto: CreateAfterSalesDto) { return this.commerce.openCase(req.customer.id, dto); }
}

@Controller('admin/commerce')
@UseGuards(AdminSessionGuard, AdminCsrfGuard, RolesGuard)
export class AdminCommerceController {
  constructor(private readonly commerce: CommerceService) {}
  @Get('payments')
  @RequireRoles(AdminRole.OWNER, AdminRole.ADMIN, AdminRole.STORE_ADMIN, AdminRole.FINANCE_MANAGER)
  payments() { return this.commerce.payments(); }
  @Post('payments/:id/refunds')
  @RequireRoles(AdminRole.OWNER, AdminRole.STORE_ADMIN, AdminRole.FINANCE_MANAGER)
  refund(@Req() req: RequestWithAdmin, @Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: RefundDto) {
    let amount: bigint;
    try { amount = BigInt(dto.amountMinor); } catch { throw new ForbiddenException('مبلغ بازپرداخت معتبر نیست.'); }
    return this.commerce.refund(id, amount, dto.idempotencyKey, req.admin!.userId);
  }
  @Get('shipping-methods')
  @RequireRoles(AdminRole.OWNER, AdminRole.ADMIN, AdminRole.STORE_ADMIN, AdminRole.ORDER_MANAGER)
  methods() { return this.commerce.shippingMethods(); }
  @Post('shipping-methods')
  @RequireRoles(AdminRole.OWNER, AdminRole.STORE_ADMIN, AdminRole.ORDER_MANAGER)
  addMethod(@Req() req: RequestWithAdmin, @Body() dto: ShippingMethodDto) {
    let feeMinor: bigint;
    try { feeMinor = BigInt(dto.feeMinor); } catch { throw new ForbiddenException('هزینه ارسال معتبر نیست.'); }
    if (feeMinor < 0n) throw new ForbiddenException('هزینه ارسال نمی‌تواند منفی باشد.');
    return this.commerce.createShippingMethod(req.admin!.userId, { ...dto, feeMinor });
  }
  @Patch('shipping-methods/:id')
  @RequireRoles(AdminRole.OWNER, AdminRole.STORE_ADMIN, AdminRole.ORDER_MANAGER)
  updateMethod(@Req() req: RequestWithAdmin, @Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: UpdateShippingMethodDto) {
    let feeMinor: bigint | undefined;
    if (dto.feeMinor !== undefined) { try { feeMinor = BigInt(dto.feeMinor); } catch { throw new ForbiddenException('هزینه ارسال معتبر نیست.'); } if (feeMinor < 0n) throw new ForbiddenException('هزینه ارسال نمی‌تواند منفی باشد.'); }
    return this.commerce.updateShippingMethod(req.admin!.userId, id, { ...dto, feeMinor });
  }
  @Get('ready-to-ship')
  @RequireRoles(AdminRole.OWNER, AdminRole.ADMIN, AdminRole.STORE_ADMIN, AdminRole.ORDER_MANAGER)
  readyToShip() { return this.commerce.readyToShip(); }
  @Get('shipments')
  @RequireRoles(AdminRole.OWNER, AdminRole.ADMIN, AdminRole.STORE_ADMIN, AdminRole.ORDER_MANAGER)
  shipments(@Query('q') q = '', @Query('status') status = '', @Query('page') rawPage?: string, @Query('pageSize') rawSize?: string) {
    if (typeof q !== 'string' || q.length > 120 || typeof status !== 'string') throw new BadRequestException('جست‌وجو و وضعیت ارسال باید مقدار یکتا و کوتاه باشند.');
    if (status && !Object.values(ShippingStatus).includes(status as ShippingStatus)) throw new BadRequestException('وضعیت ارسال معتبر نیست.');
    const parsePage = (value: string | undefined, fallback: number, maximum: number) => { if (value === undefined || value === '') return fallback; if (!/^\d{1,6}$/.test(value)) throw new BadRequestException('صفحه‌بندی معتبر نیست.'); const number = Number(value); if (!Number.isSafeInteger(number) || number < 1 || number > maximum) throw new BadRequestException('صفحه‌بندی معتبر نیست.'); return number; };
    return this.commerce.shipments({ q: q.trim(), status: status as ShippingStatus || undefined, page: parsePage(rawPage, 1, 100000), pageSize: parsePage(rawSize, 25, 100) });
  }
  @Post('shipments')
  @RequireRoles(AdminRole.OWNER, AdminRole.STORE_ADMIN, AdminRole.ORDER_MANAGER)
  createShipment(@Req() req: RequestWithAdmin, @Body() dto: CreateShipmentDto) { return this.commerce.createShipment(req.admin!.userId, dto); }
  @Patch('shipments/:id')
  @RequireRoles(AdminRole.OWNER, AdminRole.STORE_ADMIN, AdminRole.ORDER_MANAGER)
  transitionShipment(@Req() req: RequestWithAdmin, @Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: ChangeShipmentDto) { return this.commerce.transitionShipment(req.admin!.userId, id, dto.status, dto.trackingCode, dto.note); }
  @Get('after-sales')
  @RequireRoles(AdminRole.OWNER, AdminRole.ADMIN, AdminRole.STORE_ADMIN, AdminRole.SUPPORT_AGENT)
  cases(@Query('q') q = '', @Query('status') status = '', @Query('type') type = '', @Query('page') rawPage?: string, @Query('pageSize') rawSize?: string) {
    if (typeof q !== 'string' || q.length > 120 || typeof status !== 'string' || typeof type !== 'string') throw new BadRequestException('جست‌وجو و فیلترها باید مقادیر کوتاه و یکتا باشند.');
    if (status && !Object.values(AfterSalesStatus).includes(status as AfterSalesStatus)) throw new BadRequestException('وضعیت پرونده معتبر نیست.');
    if (type && !Object.values(AfterSalesType).includes(type as AfterSalesType)) throw new BadRequestException('نوع پرونده معتبر نیست.');
    const parsePage = (value: string | undefined, fallback: number, maximum: number) => { if (value === undefined || value === '') return fallback; if (!/^\d{1,6}$/.test(value)) throw new BadRequestException('صفحه‌بندی معتبر نیست.'); const number = Number(value); if (!Number.isSafeInteger(number) || number < 1 || number > maximum) throw new BadRequestException('صفحه‌بندی معتبر نیست.'); return number; };
    const page = parsePage(rawPage, 1, 100000), pageSize = parsePage(rawSize, 25, 100);
    return this.commerce.adminCases({ q: q.trim(), status: status as AfterSalesStatus || undefined, type: type as AfterSalesType || undefined, page, pageSize });
  }
  @Patch('after-sales/:id')
  @RequireRoles(AdminRole.OWNER, AdminRole.STORE_ADMIN, AdminRole.SUPPORT_AGENT)
  updateCase(@Req() req: RequestWithAdmin, @Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: UpdateAfterSalesDto) { return this.commerce.updateCase(req.admin!.userId, id, dto.status, dto.message, dto.internal ?? false); }
}
