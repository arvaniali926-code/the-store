import { Module } from '@nestjs/common';
import { AdminCommerceController, CustomerCommerceController } from './commerce.controller';
import { CommerceService } from './commerce.service';
import { CustomerGuard } from '../customers/customer.guard';
import { CustomerCsrfGuard } from '../customers/customer-csrf.guard';
import { AdminSessionGuard } from '../common/admin-session.guard';
import { AdminCsrfGuard } from '../common/csrf.guard';
import { RolesGuard } from '../common/roles.guard';

@Module({
  controllers: [CustomerCommerceController, AdminCommerceController],
  providers: [CommerceService, CustomerGuard, CustomerCsrfGuard, AdminSessionGuard, AdminCsrfGuard, RolesGuard],
  exports: [CommerceService],
})
export class CommerceModule {}
