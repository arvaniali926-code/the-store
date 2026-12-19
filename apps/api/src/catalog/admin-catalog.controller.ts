import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CatalogPublicationStatus, AdminRole } from '@prisma/client';
import {
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Request, Response } from 'express';
import { AdminSessionGuard } from '../common/admin-session.guard';
import { AdminCsrfGuard } from '../common/csrf.guard';
import { ADMIN_PERMISSIONS } from '../common/catalog-helpers';
import { RequireRoles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { RequestWithAdmin } from '../common/request-with-admin';
import { normalizeDigits } from '../common/normalization';
import { CatalogService } from './catalog.service';
import { MediaService } from './media.service';
import { CreateProductDto, CreateVariantDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { PriceChangeDto } from './dto/price-change.dto';
import { ChangeStateDto } from './dto/change-state.dto';
import { UploadMediaDto } from './dto/media.dto';
import { UpdateVariantSpecificationsDto } from './dto/update-variant-specifications.dto';
import { CreateBrandDto, UpdateBrandDto } from './dto/brand.dto';
import { CreateCategoryDto, SetCategorySpecificationsDto, UpdateCategoryDto } from './dto/category.dto';
import { CreateSpecificationDefinitionDto, UpdateSpecificationDefinitionDto } from './dto/specification-definition.dto';

function queryString(value: unknown, field: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || value.length > 200) throw new BadRequestException(`${field} must be a short string.`);
  return value.trim();
}

function positiveInteger(value: unknown, field: string, fallback: number, maximum: number): number {
  if (value === undefined || value === '') return fallback;
  if (typeof value !== 'string') throw new BadRequestException(`${field} must be a whole number.`);
  const normalized = normalizeDigits(value);
  if (!/^\d{1,5}$/.test(normalized)) throw new BadRequestException(`${field} must be a whole number.`);
  const parsed = Number(normalized);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) throw new BadRequestException(`${field} must be between 1 and ${maximum}.`);
  return parsed;
}

function requiredReason(dto: ChangeStateDto): string | undefined {
  return dto.reason?.trim();
}

function assertCanSetPrice(request: RequestWithAdmin, includesPrice: boolean): void {
  if (includesPrice && !ADMIN_PERMISSIONS[request.admin!.role].includes('catalog:price')) {
    throw new ForbiddenException('A catalog price-manager role is required to set an initial variant price.');
  }
}

@ApiTags('administrator catalog')
@Controller('admin/catalog')
@UseGuards(AdminSessionGuard, AdminCsrfGuard, RolesGuard)
export class AdminCatalogController {
  constructor(private readonly catalog: CatalogService, private readonly media: MediaService) {}

  @Get('products')
  @RequireRoles(AdminRole.CATALOG_VIEWER, AdminRole.CATALOG_EDITOR, AdminRole.CATALOG_PRICE_MANAGER, AdminRole.CATALOG_PUBLISHER, AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.ADMIN, AdminRole.PRODUCT_MANAGER)
  @ApiOperation({ summary: 'List administrative catalog records, including drafts and review states' })
  @ApiQuery({ name: 'status', required: false, enum: CatalogPublicationStatus })
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'pageSize', required: false })
  async listProducts(@Req() request: Request) {
    const status = queryString(request.query.status, 'status');
    if (status && !Object.values(CatalogPublicationStatus).includes(status as CatalogPublicationStatus)) throw new BadRequestException('status is not a catalog publication state.');
    return this.catalog.listAdminProducts({
      status: status as CatalogPublicationStatus | undefined,
      q: queryString(request.query.q, 'q'),
      page: positiveInteger(request.query.page, 'page', 1, 100_000),
      pageSize: positiveInteger(request.query.pageSize, 'pageSize', 30, 100),
    });
  }

  @Get('products/:id')
  @RequireRoles(AdminRole.CATALOG_VIEWER, AdminRole.CATALOG_EDITOR, AdminRole.CATALOG_PRICE_MANAGER, AdminRole.CATALOG_PUBLISHER, AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.ADMIN, AdminRole.PRODUCT_MANAGER)
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOperation({ summary: 'Read one administrative catalog record' })
  async getProduct(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.catalog.getAdminProduct(id);
  }

  @Post('products')
  @RequireRoles(AdminRole.CATALOG_EDITOR, AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.ADMIN, AdminRole.PRODUCT_MANAGER)
  @ApiOperation({ summary: 'Create a product family and one or more independent variants' })
  async createProduct(@Body() dto: CreateProductDto, @Req() request: RequestWithAdmin) {
    assertCanSetPrice(request, dto.variants.some((variant) => variant.priceToman !== undefined));
    return this.catalog.createProduct(dto, request.admin!.userId);
  }

  @Patch('products/:id')
  @RequireRoles(AdminRole.CATALOG_EDITOR, AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.ADMIN, AdminRole.PRODUCT_MANAGER)
  @ApiOperation({ summary: 'Update product content; changes to a published item return it to draft' })
  async updateProduct(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: UpdateProductDto, @Req() request: RequestWithAdmin) {
    return this.catalog.updateProduct(id, dto, request.admin!.userId);
  }

  @Post('products/:id/submit-for-review')
  @RequireRoles(AdminRole.CATALOG_EDITOR, AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.ADMIN, AdminRole.PRODUCT_MANAGER)
  @ApiOperation({ summary: 'Validate a draft and send it to the review queue' })
  async submitForReview(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: ChangeStateDto, @Req() request: RequestWithAdmin) {
    return this.catalog.submitForReview(id, request.admin!.userId, requiredReason(dto));
  }

  @Post('products/:id/publish')
  @RequireRoles(AdminRole.CATALOG_PUBLISHER, AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.PRODUCT_MANAGER)
  @ApiOperation({ summary: 'Publish a validated product that is in review' })
  async publishProduct(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: ChangeStateDto, @Req() request: RequestWithAdmin) {
    return this.catalog.publishProduct(id, request.admin!.userId, requiredReason(dto));
  }

  @Post('products/:id/archive')
  @RequireRoles(AdminRole.CATALOG_PUBLISHER, AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.PRODUCT_MANAGER)
  @ApiOperation({ summary: 'Remove a product from public catalog by archiving it' })
  async archiveProduct(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: ChangeStateDto, @Req() request: RequestWithAdmin) {
    return this.catalog.archiveProduct(id, request.admin!.userId, requiredReason(dto));
  }

  @Post('products/:id/variants')
  @RequireRoles(AdminRole.CATALOG_EDITOR, AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.ADMIN, AdminRole.PRODUCT_MANAGER)
  @ApiOperation({ summary: 'Add a separately identified variant to a product family' })
  async addVariant(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: CreateVariantDto, @Req() request: RequestWithAdmin) {
    assertCanSetPrice(request, dto.priceToman !== undefined);
    return this.catalog.addVariant(id, dto, request.admin!.userId);
  }

  @Put('products/:productId/variants/:variantId/specifications')
  @RequireRoles(AdminRole.CATALOG_EDITOR, AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.ADMIN, AdminRole.PRODUCT_MANAGER)
  @ApiOperation({ summary: 'Replace typed variant specifications and return published content to draft' })
  async updateVariantSpecifications(
    @Param('productId', new ParseUUIDPipe({ version: '4' })) productId: string,
    @Param('variantId', new ParseUUIDPipe({ version: '4' })) variantId: string,
    @Body() dto: UpdateVariantSpecificationsDto,
    @Req() request: RequestWithAdmin,
  ) {
    return this.catalog.updateVariantSpecifications(productId, variantId, dto, request.admin!.userId);
  }

  @Post('products/:productId/variants/:variantId/price')
  @RequireRoles(AdminRole.CATALOG_PRICE_MANAGER, AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.PRODUCT_MANAGER)
  @ApiOperation({ summary: 'Append an exact Rial price version from a whole Toman input' })
  async changePrice(
    @Param('productId', new ParseUUIDPipe({ version: '4' })) productId: string,
    @Param('variantId', new ParseUUIDPipe({ version: '4' })) variantId: string,
    @Body() dto: PriceChangeDto,
    @Req() request: RequestWithAdmin,
  ) {
    return this.catalog.changeVariantPrice(productId, variantId, dto, request.admin!.userId);
  }

  @Post('products/:productId/media')
  @RequireRoles(AdminRole.CATALOG_EDITOR, AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.ADMIN, AdminRole.PRODUCT_MANAGER)
  @UseInterceptors(FileInterceptor('file', {
    storage: memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (_request, file, callback) => {
      const allowed = new Set(['image/jpeg', 'image/png', 'image/webp']);
      if (!allowed.has(file.mimetype)) callback(new BadRequestException('Only JPEG, PNG, and WebP images are accepted.'), false);
      else callback(null, true);
    },
  }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', required: ['file', 'altText'], properties: { file: { type: 'string', format: 'binary' }, altText: { type: 'string' }, variantId: { type: 'string', format: 'uuid' }, isPrimary: { type: 'boolean' } } } })
  @ApiOperation({ summary: 'Validate, re-encode and store a catalog image outside the public web root' })
  async uploadMedia(
    @Param('productId', new ParseUUIDPipe({ version: '4' })) productId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: UploadMediaDto,
    @Req() request: RequestWithAdmin,
  ) {
    if (!file) throw new BadRequestException('Choose a JPEG, PNG, or WebP image.');
    return this.media.upload(productId, file, dto, request.admin!.userId);
  }

  @Delete('products/:productId/media/:mediaId')
  @RequireRoles(AdminRole.CATALOG_EDITOR, AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.ADMIN, AdminRole.PRODUCT_MANAGER)
  @ApiOperation({ summary: 'Delete a catalog media asset; an item with no images returns to draft' })
  async deleteMedia(
    @Param('productId', new ParseUUIDPipe({ version: '4' })) productId: string,
    @Param('mediaId', new ParseUUIDPipe({ version: '4' })) mediaId: string,
    @Req() request: RequestWithAdmin,
  ) {
    return this.media.delete(productId, mediaId, request.admin!.userId);
  }

  @Get('media/:id')
  @RequireRoles(AdminRole.CATALOG_VIEWER, AdminRole.CATALOG_EDITOR, AdminRole.CATALOG_PRICE_MANAGER, AdminRole.CATALOG_PUBLISHER, AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.ADMIN, AdminRole.PRODUCT_MANAGER)
  @ApiOperation({ summary: 'Read a catalog image for authenticated administrator preview' })
  async adminMedia(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Res() response: Response) {
    const file = await this.media.streamAdmin(id);
    response.setHeader('Content-Type', file.mimeType);
    response.setHeader('Content-Length', file.sizeBytes);
    response.setHeader('Cache-Control', 'private, no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    response.status(200).send(file.buffer);
  }

  @Get('brands')
  @RequireRoles(AdminRole.CATALOG_VIEWER, AdminRole.CATALOG_EDITOR, AdminRole.CATALOG_PRICE_MANAGER, AdminRole.CATALOG_PUBLISHER, AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.ADMIN, AdminRole.PRODUCT_MANAGER)
  async adminBrands() {
    return this.catalog.listAdminBrands();
  }

  @Post('brands')
  @RequireRoles(AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.PRODUCT_MANAGER)
  async createBrand(@Body() dto: CreateBrandDto, @Req() request: RequestWithAdmin) {
    return this.catalog.createBrand(dto, request.admin!.userId);
  }

  @Patch('brands/:id')
  @RequireRoles(AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.PRODUCT_MANAGER)
  async updateBrand(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: UpdateBrandDto, @Req() request: RequestWithAdmin) {
    return this.catalog.updateBrand(id, dto, request.admin!.userId);
  }

  @Get('categories')
  @RequireRoles(AdminRole.CATALOG_VIEWER, AdminRole.CATALOG_EDITOR, AdminRole.CATALOG_PRICE_MANAGER, AdminRole.CATALOG_PUBLISHER, AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.ADMIN, AdminRole.PRODUCT_MANAGER)
  async adminCategories() {
    return this.catalog.listAdminCategories();
  }

  @Post('categories')
  @RequireRoles(AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.PRODUCT_MANAGER)
  async createCategory(@Body() dto: CreateCategoryDto, @Req() request: RequestWithAdmin) {
    return this.catalog.createCategory(dto, request.admin!.userId);
  }

  @Patch('categories/:id')
  @RequireRoles(AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.PRODUCT_MANAGER)
  async updateCategory(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: UpdateCategoryDto, @Req() request: RequestWithAdmin) {
    return this.catalog.updateCategory(id, dto, request.admin!.userId);
  }

  @Put('categories/:id/specifications')
  @RequireRoles(AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.PRODUCT_MANAGER)
  async setCategorySpecifications(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: SetCategorySpecificationsDto, @Req() request: RequestWithAdmin) {
    return this.catalog.setCategorySpecifications(id, dto, request.admin!.userId);
  }

  @Get('specifications')
  @RequireRoles(AdminRole.CATALOG_VIEWER, AdminRole.CATALOG_EDITOR, AdminRole.CATALOG_PRICE_MANAGER, AdminRole.CATALOG_PUBLISHER, AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.ADMIN, AdminRole.PRODUCT_MANAGER)
  async adminSpecificationDefinitions() {
    return this.catalog.listAdminSpecificationDefinitions();
  }

  @Post('specifications')
  @RequireRoles(AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.PRODUCT_MANAGER)
  async createSpecification(@Body() dto: CreateSpecificationDefinitionDto, @Req() request: RequestWithAdmin) {
    return this.catalog.createSpecificationDefinition(dto, request.admin!.userId);
  }

  @Patch('specifications/:id')
  @RequireRoles(AdminRole.STORE_ADMIN, AdminRole.OWNER, AdminRole.PRODUCT_MANAGER)
  async updateSpecification(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string, @Body() dto: UpdateSpecificationDefinitionDto, @Req() request: RequestWithAdmin) {
    return this.catalog.updateSpecificationDefinition(id, dto, request.admin!.userId);
  }

  @Get('audit')
  @RequireRoles(AdminRole.STORE_ADMIN, AdminRole.OWNER)
  @ApiOperation({ summary: 'Read append-only catalog audit events' })
  @ApiQuery({ name: 'targetType', required: false })
  @ApiQuery({ name: 'targetId', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'pageSize', required: false })
  async audit(@Req() request: Request) {
    return this.catalog.listAdminAudit({
      targetType: queryString(request.query.targetType, 'targetType'),
      targetId: queryString(request.query.targetId, 'targetId'),
      page: positiveInteger(request.query.page, 'page', 1, 100_000),
      pageSize: positiveInteger(request.query.pageSize, 'pageSize', 50, 100),
    });
  }
}
