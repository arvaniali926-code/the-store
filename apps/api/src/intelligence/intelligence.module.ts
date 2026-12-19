import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { IntelligenceController } from './intelligence.controller';
import { IntelligenceService } from './intelligence.service';
import { AdminIntelligenceController } from './admin-intelligence.controller';
import { AdminSessionGuard } from '../common/admin-session.guard';
import { AdminCsrfGuard } from '../common/csrf.guard';
import { RolesGuard } from '../common/roles.guard';
@Module({ imports: [CatalogModule], controllers: [IntelligenceController, AdminIntelligenceController], providers: [IntelligenceService, AdminSessionGuard, AdminCsrfGuard, RolesGuard] })
export class IntelligenceModule {}
