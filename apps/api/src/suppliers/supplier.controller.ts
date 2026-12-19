import { BadRequestException, Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AdminRole, SupplierStatus } from '@prisma/client';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AdminSessionGuard } from '../common/admin-session.guard';
import { AdminCsrfGuard } from '../common/csrf.guard';
import { RequireRoles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { RequestWithAdmin } from '../common/request-with-admin';
import { ArchiveSupplierDto, CreateSupplierCategoryDto, CreateSupplierDto, CreateSupplierOfferDto, ChangeSupplierCostDto, CreateSupplierSnapshotDto, ReviewSupplierSnapshotDto, SetSupplierStatusDto, UpdateSupplierDto, UpdateSupplierCategoryDto, UpdateSupplierOfferDto } from './supplier.dto';
import { SupplierService } from './supplier.service';

const supplierRoles = [AdminRole.OWNER, AdminRole.ADMIN, AdminRole.SUPPLIER_MANAGER, AdminRole.STORE_ADMIN] as const;
const snapshotRoles = [AdminRole.OWNER, AdminRole.SUPPLIER_MANAGER, AdminRole.INVENTORY_MANAGER, AdminRole.STORE_ADMIN] as const;
const costRoles = [AdminRole.OWNER, AdminRole.SUPPLIER_MANAGER, AdminRole.STORE_ADMIN] as const;

function pageValue(value: unknown, field: string, fallback: number, max: number): number {
  if (value === undefined || value === '') return fallback;
  if (typeof value !== 'string' || !/^\d{1,5}$/.test(value)) throw new BadRequestException(`${field} must be a whole number.`);
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 1 || number > max) throw new BadRequestException(`${field} must be between 1 and ${max}.`);
  return number;
}
function shortQuery(value: unknown, field: string, max = 120): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || value.length > max) throw new BadRequestException(`${field} must be a short string.`);
  return value.trim() || undefined;
}

@ApiTags('administrator suppliers')
@Controller('admin/suppliers')
@UseGuards(AdminSessionGuard, AdminCsrfGuard, RolesGuard)
export class SupplierController {
  constructor(private readonly suppliers: SupplierService) {}

  @Get('variants')
  @RequireRoles(...supplierRoles)
  @ApiOperation({ summary: 'Search active published exact variants for supplier-offer linking without exposing supplier prices' })
  variantSearch(@Query() query: Record<string, unknown>) {
    return this.suppliers.searchVariants({ q: shortQuery(query.q, 'q'), page: pageValue(query.page, 'page', 1, 100000), pageSize: pageValue(query.pageSize, 'pageSize', 100, 100) });
  }

  @Get('categories')
  @RequireRoles(...supplierRoles)
  @ApiOperation({ summary: 'List extensible supplier categories' })
  categories() { return this.suppliers.listCategories(); }

  @Post('categories')
  @RequireRoles(...supplierRoles)
  @ApiOperation({ summary: 'Create a supplier category' })
  createCategory(@Body() dto: CreateSupplierCategoryDto, @Req() request: RequestWithAdmin) {
    return this.suppliers.createCategory(dto, request.admin!.userId);
  }

  @Patch('categories/:categoryId')
  @RequireRoles(...supplierRoles)
  @ApiOperation({ summary: 'Rename or deactivate a supplier category without deleting its history' })
  updateCategory(@Param('categoryId', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: UpdateSupplierCategoryDto, @Req() request: RequestWithAdmin) {
    return this.suppliers.updateCategory(id, dto, request.admin!.userId);
  }

  @Get()
  @RequireRoles(...supplierRoles)
  @ApiOperation({ summary: 'Search, filter, sort and paginate suppliers (private fields are administrator-only)' })
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'categoryId', required: false, format: 'uuid' })
  @ApiQuery({ name: 'status', required: false, enum: SupplierStatus })
  async list(@Query() query: Record<string, unknown>) {
    const statusText = shortQuery(query.status, 'status');
    if (statusText && !Object.values(SupplierStatus).includes(statusText as SupplierStatus)) throw new BadRequestException('status is invalid.');
    const sortText = shortQuery(query.sort, 'sort');
    if (sortText && !['name', 'created', 'status'].includes(sortText)) throw new BadRequestException('sort must be name, created or status.');
    const categoryId = shortQuery(query.categoryId, 'categoryId');
    if (categoryId && !/^[0-9a-f-]{36}$/i.test(categoryId)) throw new BadRequestException('categoryId must be a UUID.');
    return this.suppliers.listSuppliers({
      q: shortQuery(query.q, 'q'), categoryId, status: statusText as SupplierStatus | undefined,
      page: pageValue(query.page, 'page', 1, 100000), pageSize: pageValue(query.pageSize, 'pageSize', 25, 100),
      sort: (sortText ?? 'name') as 'name' | 'created' | 'status',
    });
  }

  @Post()
  @RequireRoles(...supplierRoles)
  @ApiOperation({ summary: 'Create an inactive supplier record' })
  create(@Body() dto: CreateSupplierDto, @Req() request: RequestWithAdmin) {
    return this.suppliers.createSupplier(dto, request.admin!.userId);
  }

  @Get(':id')
  @RequireRoles(...supplierRoles)
  @ApiOperation({ summary: 'Read supplier contact/commercial details and its exact-variant offers' })
  get(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) { return this.suppliers.getSupplier(id); }

  @Patch(':id')
  @RequireRoles(...supplierRoles)
  @ApiOperation({ summary: 'Update supplier administrative and private contact fields' })
  update(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: UpdateSupplierDto, @Req() request: RequestWithAdmin) {
    return this.suppliers.updateSupplier(id, dto, request.admin!.userId);
  }

  @Patch(':id/status')
  @RequireRoles(...supplierRoles)
  @ApiOperation({ summary: 'Activate or deactivate a supplier' })
  setStatus(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: SetSupplierStatusDto, @Req() request: RequestWithAdmin) {
    return this.suppliers.setSupplierStatus(id, dto.status, dto.reason, request.admin!.userId);
  }

  @Post(':id/archive')
  @RequireRoles(...supplierRoles)
  @ApiOperation({ summary: 'Soft-archive a supplier; commercial and offer history remain available' })
  archive(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() body: ArchiveSupplierDto, @Req() request: RequestWithAdmin) {
    return this.suppliers.archiveSupplier(id, body.reason.trim(), request.admin!.userId);
  }

  @Post(':id/offers')
  @RequireRoles(...supplierRoles)
  @ApiOperation({ summary: 'Create a supplier offer for one exact product variant' })
  createOffer(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: CreateSupplierOfferDto, @Req() request: RequestWithAdmin) {
    return this.suppliers.createOffer(id, dto, request.admin!.userId);
  }

  @Patch(':id/offers/:offerId')
  @RequireRoles(...supplierRoles)
  @ApiOperation({ summary: 'Change offer activity, lead time or explicit orderable policy without changing its purchase cost' })
  updateOffer(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Param('offerId', new ParseUUIDPipe({ version: '4' })) offerId: string, @Body() dto: UpdateSupplierOfferDto, @Req() request: RequestWithAdmin) {
    return this.suppliers.updateOffer(id, offerId, dto, request.admin!.userId);
  }

  @Patch(':id/offers/:offerId/cost')
  @RequireRoles(...costRoles)
  @ApiOperation({ summary: 'Append an exact-decimal purchase cost version; customer selling prices are not changed' })
  changeCost(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Param('offerId', new ParseUUIDPipe({ version: '4' })) offerId: string, @Body() dto: ChangeSupplierCostDto, @Req() request: RequestWithAdmin) {
    return this.suppliers.changeCost(id, offerId, dto, request.admin!.userId);
  }

  @Get(':id/offers/:offerId/cost-history')
  @RequireRoles(...costRoles)
  @ApiOperation({ summary: 'Read immutable supplier purchase cost history; never a public selling-price endpoint' })
  costHistory(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Param('offerId', new ParseUUIDPipe({ version: '4' })) offerId: string, @Query('page') page: unknown, @Query('pageSize') pageSize: unknown) {
    return this.suppliers.listCostHistory(id, offerId, pageValue(page, 'page', 1, 100000), pageValue(pageSize, 'pageSize', 25, 100));
  }

  @Get(':id/offers/:offerId/snapshots')
  @RequireRoles(...snapshotRoles)
  @ApiOperation({ summary: 'Read append-preserved supplier snapshot history with verification and freshness states' })
  snapshots(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Param('offerId', new ParseUUIDPipe({ version: '4' })) offerId: string, @Query('page') page: unknown, @Query('pageSize') pageSize: unknown) {
    return this.suppliers.listStockSnapshots(id, offerId, pageValue(page, 'page', 1, 100000), pageValue(pageSize, 'pageSize', 25, 100));
  }

  @Post(':id/offers/:offerId/snapshots')
  @RequireRoles(...snapshotRoles)
  @ApiOperation({ summary: 'Record a supplier-reported stock snapshot, explicitly unverified and separate from physical stock' })
  createSnapshot(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Param('offerId', new ParseUUIDPipe({ version: '4' })) offerId: string, @Body() dto: CreateSupplierSnapshotDto, @Req() request: RequestWithAdmin) {
    return this.suppliers.createStockSnapshot(id, offerId, dto, request.admin!.userId);
  }

  @Post(':id/offers/:offerId/snapshots/:snapshotId/review')
  @RequireRoles(...snapshotRoles)
  @ApiOperation({ summary: 'Verify or reject a supplier snapshot with a named reviewer and timestamp' })
  reviewSnapshot(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Param('offerId', new ParseUUIDPipe({ version: '4' })) offerId: string, @Param('snapshotId', new ParseUUIDPipe({ version: '4' })) snapshotId: string, @Body() dto: ReviewSupplierSnapshotDto, @Req() request: RequestWithAdmin) {
    return this.suppliers.reviewStockSnapshot(id, offerId, snapshotId, dto.status, dto.notes, request.admin!.userId);
  }
}
