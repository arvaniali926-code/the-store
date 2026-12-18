import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(config: ConfigService) {
    const connectionString = config.get<string>('DATABASE_URL') ??
      'postgresql://store_local:local-only-not-a-credential@127.0.0.1:54329/store_local?schema=public';
    const requestedMax = Number(config.get<string>('PG_POOL_MAX') ?? '1');
    const adapter = new PrismaPg({
      connectionString,
      // A small pool supports PostgreSQL safely while also keeping the PGlite demo
      // adapter within its documented single-connection use case.
      max: Number.isSafeInteger(requestedMax) && requestedMax > 0 ? requestedMax : 1,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 5_000,
      application_name: 'the-store-catalog-api',
    });
    super({ adapter });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
