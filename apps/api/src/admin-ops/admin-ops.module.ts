import { Module } from '@nestjs/common';
import { AdminOpsController } from './admin-ops.controller';
import { AdminOpsService } from './admin-ops.service';
import { AdminSessionGuard } from '../common/admin-session.guard';
import { AdminCsrfGuard } from '../common/csrf.guard';
import { RolesGuard } from '../common/roles.guard';
import { CustomerModule } from '../customers/customer.module';
import { InventoryModule } from '../inventory/inventory.module';

@Module({ imports: [CustomerModule, InventoryModule], controllers: [AdminOpsController], providers: [AdminOpsService, AdminSessionGuard, AdminCsrfGuard, RolesGuard] })
export class AdminOpsModule {}
