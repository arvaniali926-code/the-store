import { Module } from '@nestjs/common';
import { AdminSessionGuard } from '../common/admin-session.guard';
import { AdminCsrfGuard } from '../common/csrf.guard';
import { RolesGuard } from '../common/roles.guard';
import { SupplierController } from './supplier.controller';
import { SupplierService } from './supplier.service';

@Module({
  controllers: [SupplierController],
  providers: [SupplierService, AdminSessionGuard, AdminCsrfGuard, RolesGuard],
  exports: [SupplierService],
})
export class SupplierModule {}
