import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards, ForbiddenException } from '@nestjs/common';
import { AdminRole } from '@prisma/client';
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
@RequireRoles(AdminRole.STORE_ADMIN)
export class AdminCommerceController {
  constructor(private readonly commerce: CommerceService) {}
  @Get('payments') payments() { return this.commerce.payments(); }
  @Post('payments/:id/refunds') refund(@Req() req: RequestWithAdmin, @Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: RefundDto) {
    let amount: bigint;
    try { amount = BigInt(dto.amountMinor); } catch { throw new ForbiddenException('مبلغ بازپرداخت معتبر نیست.'); }
    return this.commerce.refund(id, amount, dto.idempotencyKey, req.admin!.userId);
  }
  @Get('shipping-methods') methods() { return this.commerce.shippingMethods(); }
  @Post('shipping-methods') addMethod(@Req() req: RequestWithAdmin, @Body() dto: ShippingMethodDto) {
    let feeMinor: bigint;
    try { feeMinor = BigInt(dto.feeMinor); } catch { throw new ForbiddenException('هزینه ارسال معتبر نیست.'); }
    if (feeMinor < 0n) throw new ForbiddenException('هزینه ارسال نمی‌تواند منفی باشد.');
    return this.commerce.createShippingMethod(req.admin!.userId, { ...dto, feeMinor });
  }
  @Patch('shipping-methods/:id') updateMethod(@Req() req: RequestWithAdmin, @Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: UpdateShippingMethodDto) {
    let feeMinor: bigint | undefined;
    if (dto.feeMinor !== undefined) { try { feeMinor = BigInt(dto.feeMinor); } catch { throw new ForbiddenException('هزینه ارسال معتبر نیست.'); } if (feeMinor < 0n) throw new ForbiddenException('هزینه ارسال نمی‌تواند منفی باشد.'); }
    return this.commerce.updateShippingMethod(req.admin!.userId, id, { ...dto, feeMinor });
  }
  @Get('shipments') shipments() { return this.commerce.shipments(); }
  @Post('shipments') createShipment(@Req() req: RequestWithAdmin, @Body() dto: CreateShipmentDto) { return this.commerce.createShipment(req.admin!.userId, dto); }
  @Patch('shipments/:id') transitionShipment(@Req() req: RequestWithAdmin, @Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: ChangeShipmentDto) { return this.commerce.transitionShipment(req.admin!.userId, id, dto.status, dto.trackingCode, dto.note); }
  @Get('after-sales') cases() { return this.commerce.adminCases(); }
  @Patch('after-sales/:id') updateCase(@Req() req: RequestWithAdmin, @Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: UpdateAfterSalesDto) { return this.commerce.updateCase(req.admin!.userId, id, dto.status, dto.message, dto.internal ?? false); }
}
