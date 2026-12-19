import { BadRequestException, Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AdminRole, InventoryDiscrepancyStatus } from '@prisma/client';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AdminSessionGuard } from '../common/admin-session.guard';
import { AdminCsrfGuard } from '../common/csrf.guard';
import { RequireRoles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { RequestWithAdmin } from '../common/request-with-admin';
import { CreateDiscrepancyDto, InventoryMovementDto, ResolveDiscrepancyDto, UpdateAlertRuleDto, UpdateInventoryPolicyDto } from './inventory.dto';
import { InventoryService } from './inventory.service';

const viewerRoles = [AdminRole.OWNER, AdminRole.ADMIN, AdminRole.INVENTORY_VIEWER, AdminRole.INVENTORY_MANAGER, AdminRole.STORE_ADMIN] as const;
const managerRoles = [AdminRole.OWNER, AdminRole.ADMIN, AdminRole.INVENTORY_MANAGER, AdminRole.STORE_ADMIN] as const;
const alertManagerRoles = [AdminRole.OWNER, AdminRole.INVENTORY_MANAGER, AdminRole.STORE_ADMIN] as const;
function numberQuery(value: unknown, field: string, fallback: number, max: number): number {
  if (value === undefined || value === '') return fallback;
  if (typeof value !== 'string' || !/^\d{1,5}$/.test(value)) throw new BadRequestException(`${field} must be a whole number.`);
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > max) throw new BadRequestException(`${field} must be between 1 and ${max}.`);
  return parsed;
}

@ApiTags('administrator inventory')
@Controller('admin/inventory')
@UseGuards(AdminSessionGuard, AdminCsrfGuard, RolesGuard)
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @Get('policy')
  @RequireRoles(...viewerRoles)
  @ApiOperation({ summary: 'Read fail-closed supplier snapshot freshness and orderability settings' })
  policy() { return this.inventory.getPolicy(); }

  @Patch('policy')
  @RequireRoles(...managerRoles)
  @ApiOperation({ summary: 'Configure snapshot TTL and the explicit supplier-orderable gate; defaults are disabled' })
  updatePolicy(@Body() dto: UpdateInventoryPolicyDto, @Req() request: RequestWithAdmin) {
    return this.inventory.updatePolicy(dto, request.admin!.userId);
  }

  @Get('discrepancies')
  @RequireRoles(...viewerRoles)
  @ApiOperation({ summary: 'List stock discrepancies and their reviewed/resolved history state' })
  async discrepancies(@Query() query: Record<string, unknown>) {
    const statusText = query.status;
    if (statusText !== undefined && (typeof statusText !== 'string' || !Object.values(InventoryDiscrepancyStatus).includes(statusText as InventoryDiscrepancyStatus))) throw new BadRequestException('status must be OPEN, REVIEWED or RESOLVED.');
    return this.inventory.listDiscrepancies({ status: statusText as InventoryDiscrepancyStatus | undefined, page: numberQuery(query.page, 'page', 1, 100000), pageSize: numberQuery(query.pageSize, 'pageSize', 25, 100) });
  }

  @Get('alerts')
  @RequireRoles(...viewerRoles)
  @ApiOperation({ summary: 'List configured, local administrative inventory alerts; no outbound notifications are sent' })
  alerts(@Query() query: Record<string, unknown>) {
    return this.inventory.listAlerts({ page: numberQuery(query.page, 'page', 1, 100000), pageSize: numberQuery(query.pageSize, 'pageSize', 25, 100) });
  }

  @Get('alert-rules')
  @RequireRoles(...viewerRoles)
  @ApiOperation({ summary: 'List configurable threshold rules (disabled until an administrator enables them)' })
  alertRules() { return this.inventory.listAlertRules(); }

  @Patch('alert-rules/:key')
  @RequireRoles(...alertManagerRoles)
  @ApiOperation({ summary: 'Update an administrative alert threshold and enabled state' })
  updateAlertRule(@Param('key') key: string, @Body() dto: UpdateAlertRuleDto, @Req() request: RequestWithAdmin) {
    if (!/^[A-Z_]{3,80}$/.test(key)) throw new BadRequestException('Alert rule key is invalid.');
    return this.inventory.updateAlertRule(key, dto, request.admin!.userId);
  }

  @Post('discrepancies/:id/resolve')
  @RequireRoles(...managerRoles)
  @ApiOperation({ summary: 'Resolve an inventory discrepancy without silently changing physical stock' })
  resolveDiscrepancy(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: ResolveDiscrepancyDto, @Req() request: RequestWithAdmin) {
    return this.inventory.resolveDiscrepancy(id, dto.notes, request.admin!.userId);
  }

  @Get()
  @RequireRoles(...viewerRoles)
  @ApiOperation({ summary: 'Search and paginate exact product variants with separate physical, reserved and supplier states' })
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'tracked', required: false, enum: ['true', 'false'] })
  async list(@Query() query: Record<string, unknown>) {
    const sort = query.sort === undefined ? 'title' : query.sort;
    if (typeof sort !== 'string' || !['title', 'sku', 'updated'].includes(sort)) throw new BadRequestException('sort must be title, sku or updated.');
    if (query.tracked !== undefined && query.tracked !== 'true' && query.tracked !== 'false') throw new BadRequestException('tracked must be true or false.');
    const q = query.q;
    if (q !== undefined && (typeof q !== 'string' || q.length > 160)) throw new BadRequestException('q must be a short search string.');
    return this.inventory.listInventory({
      q: typeof q === 'string' ? q.trim() : undefined,
      tracked: query.tracked === undefined ? undefined : query.tracked === 'true',
      sort: sort as 'title' | 'sku' | 'updated',
      page: numberQuery(query.page, 'page', 1, 100000),
      pageSize: numberQuery(query.pageSize, 'pageSize', 25, 100),
    });
  }

  @Get(':variantId')
  @RequireRoles(...viewerRoles)
  @ApiOperation({ summary: 'Read one variant balance, supplier snapshots, immutable physical ledger, and discrepancies' })
  detail(@Param('variantId', new ParseUUIDPipe({ version: '4' })) variantId: string, @Query('page') page: unknown, @Query('pageSize') pageSize: unknown) {
    return this.inventory.getInventoryDetail(variantId, numberQuery(page, 'page', 1, 100000), numberQuery(pageSize, 'pageSize', 25, 100));
  }

  @Post(':variantId/movements')
  @RequireRoles(...managerRoles)
  @ApiOperation({ summary: 'Post a locked, audited stock ledger event; supplier snapshots never create receipts' })
  movement(@Param('variantId', new ParseUUIDPipe({ version: '4' })) variantId: string, @Body() dto: InventoryMovementDto, @Req() request: RequestWithAdmin) {
    return this.inventory.postMovement(variantId, dto, request.admin!.userId);
  }

  @Post(':variantId/discrepancies')
  @RequireRoles(...managerRoles)
  @ApiOperation({ summary: 'Record a stock discrepancy separately from any physical adjustment' })
  createDiscrepancy(@Param('variantId', new ParseUUIDPipe({ version: '4' })) variantId: string, @Body() dto: CreateDiscrepancyDto, @Req() request: RequestWithAdmin) {
    return this.inventory.createDiscrepancy(variantId, dto, request.admin!.userId);
  }
}
