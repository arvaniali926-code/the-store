import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { CatalogModule } from './catalog/catalog.module';
import { InventoryModule } from './inventory/inventory.module';
import { SupplierModule } from './suppliers/supplier.module';
import { HealthController } from './common/health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { CustomerModule } from './customers/customer.module';
import { CommerceModule } from './commerce/commerce.module';
import { AdminOpsModule } from './admin-ops/admin-ops.module';
import { IntelligenceModule } from './intelligence/intelligence.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['../../.env', '.env'] }),
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 120, setHeaders: true }]),
    PrismaModule,
    AuthModule,
    CatalogModule,
    SupplierModule,
    InventoryModule,
    CustomerModule,
    CommerceModule,
    AdminOpsModule,
    IntelligenceModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
