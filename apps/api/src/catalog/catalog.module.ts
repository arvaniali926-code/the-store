import { Module } from '@nestjs/common';
import { AdminCatalogController } from './admin-catalog.controller';
import { CatalogController } from './catalog.controller';
import { CatalogService } from './catalog.service';
import { MediaService } from './media.service';
import { AdminSessionGuard } from '../common/admin-session.guard';
import { AdminCsrfGuard } from '../common/csrf.guard';
import { RolesGuard } from '../common/roles.guard';
import { InventoryModule } from '../inventory/inventory.module';

@Module({
  imports: [InventoryModule],
  controllers: [CatalogController, AdminCatalogController],
  providers: [CatalogService, MediaService, AdminSessionGuard, AdminCsrfGuard, RolesGuard],
  exports: [CatalogService, MediaService],
})
export class CatalogModule {}
