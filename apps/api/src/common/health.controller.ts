import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('service')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Lightweight process health check (not a database readiness probe)' })
  health() {
    return { status: 'ok', service: 'catalog-api', dataMode: 'synthetic-demo-only-for-seeded-records' };
  }
}
