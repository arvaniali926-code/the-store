import { Module } from '@nestjs/common';
import { AdminSessionGuard } from '../common/admin-session.guard';
import { AdminCsrfGuard } from '../common/csrf.guard';
import { RolesGuard } from '../common/roles.guard';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import { AvailabilityService } from './availability.service';

@Module({
  controllers: [InventoryController],
  providers: [InventoryService, AvailabilityService, AdminSessionGuard, AdminCsrfGuard, RolesGuard],
  exports: [InventoryService, AvailabilityService],
})
export class InventoryModule {}
