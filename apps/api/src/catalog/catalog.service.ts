import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  AdminRole,
  CatalogPublicationStatus,
  Prisma,
  SpecificationDefinition,
  SpecificationValueType,
  VerificationStatus,
} from '@prisma/client';
import { appendAudit } from '../common/audit';
import {
  ADMIN_PERMISSIONS,
  AdminProductRecord,
  parseCatalogQuery,
  PRODUCT_ADMIN_INCLUDE,
  RawCatalogQuery,
  uniqueSlug,
} from '../common/catalog-helpers';
import { moneyView, tomanToRial } from '../common/money';
import { normalizeSearch } from '../common/normalization';
import { normalizedProductSearch, typedSpecificationValue } from '../common/validation';
import { PrismaService } from '../prisma/prisma.service';
import { AvailabilityService } from '../inventory/availability.service';
import { AvailabilityStatus, summarizeAvailability } from '../inventory/availability';
import { CreateProductDto, CreateVariantDto } from './dto/create-product.dto';
import { PriceChangeDto } from './dto/price-change.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { UpdateVariantSpecificationsDto } from './dto/update-variant-specifications.dto';
import { CreateBrandDto, UpdateBrandDto } from './dto/brand.dto';
import { CategorySpecificationLinkDto, CreateCategoryDto, SetCategorySpecificationsDto, UpdateCategoryDto } from './dto/category.dto';
import { CreateSpecificationDefinitionDto, UpdateSpecificationDefinitionDto } from './dto/specification-definition.dto';

const PUBLISHED_NOW: Prisma.ProductWhereInput = {
  publicationStatus: CatalogPublicationStatus.PUBLISHED,
  brand: { isActive: true },
  category: { isActive: true },
};

const PUBLIC_MEDIA_INCLUDE = {
  media: { orderBy: [{ isPrimary: 'desc' as const }, { sortOrder: 'asc' as const }, { createdAt: 'asc' as const }] },
  brand: { select: { name: true, slug: true } },
  category: { select: { name: true, slug: true } },
  variants: {
    where: { isActive: true },
    orderBy: [{ isDefault: 'desc' as const }, { label: 'asc' as const }],
    include: {
      specifications: {
        where: { definition: { isActive: true } },
        include: { definition: true },
        orderBy: { definition: { sortOrder: 'asc' as const } },
      },
      media: { orderBy: [{ isPrimary: 'desc' as const }, { sortOrder: 'asc' as const }] },
    },
  },
} satisfies Prisma.ProductInclude;

type PublicProductRecord = Prisma.ProductGetPayload<{ include: typeof PUBLIC_MEDIA_INCLUDE }>;
type SpecificationInput = { key: string; value: string | boolean; source?: string };
type BuiltSpecificationRow = {
  definitionId: string;
  valueText: string | null;
  valueInteger: bigint | null;
  valueDecimal: Prisma.Decimal | null;
  valueBoolean: boolean | null;
  unitCode: string | null;
  source: string;
  verificationStatus: VerificationStatus;
};

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService, @Optional() private readonly availability?: AvailabilityService) {}

  async listPublicProducts(raw: RawCatalogQuery) {
    const filterDefinitions = await this.prisma.specificationDefinition.findMany({
      where: { isActive: true, isFilterable: true },
      select: { id: true, key: true, valueType: true, enumOptions: true, categories: { select: { categoryId: true } } },
    });
    const allowedKeys = new Set(filterDefinitions.map((definition) => definition.key));
    const query = parseCatalogQuery(raw, allowedKeys);
    const category = query.category
      ? await this.prisma.category.findUnique({ where: { slug: query.category }, select: { id: true, slug: true } })
      : null;
    if (query.category && !category) throw new NotFoundException('The requested catalog category was not found.');

    const variantConditions: Prisma.ProductVariantWhereInput[] = [
      { isActive: true, priceRial: { not: null }, OR: [{ priceValidUntil: null }, { priceValidUntil: { gt: new Date() } }] },
    ];
    if (query.minPriceRial !== undefined || query.maxPriceRial !== undefined) {
      variantConditions.push({
        priceRial: {
          not: null,
          ...(query.minPriceRial !== undefined ? { gte: query.minPriceRial } : {}),
          ...(query.maxPriceRial !== undefined ? { lte: query.maxPriceRial } : {}),
        },
      });
    }

    for (const [key, value] of Object.entries(query.specifications)) {
      const definition = filterDefinitions.find((item) => item.key === key);
      if (!definition) throw new BadRequestException(`Specification ${key} is not available as a public filter.`);
      if (category && !definition.categories.some((link) => link.categoryId === category.id)) {
        throw new BadRequestException(`Specification ${key} does not apply to the selected category.`);
      }
      const typed = typedSpecificationValue(definition.valueType, value, definition.enumOptions, key);
      variantConditions.push({
        specifications: {
          some: {
            definitionId: definition.id,
            ...(typed.valueText !== undefined ? { valueText: typed.valueText } : {}),
            ...(typed.valueInteger !== undefined ? { valueInteger: typed.valueInteger } : {}),
            ...(typed.valueDecimal !== undefined ? { valueDecimal: typed.valueDecimal } : {}),
            ...(typed.valueBoolean !== undefined ? { valueBoolean: typed.valueBoolean } : {}),
          },
        },
      });
    }

    const where: Prisma.ProductWhereInput = {
      ...PUBLISHED_NOW,
      variants: { some: { AND: variantConditions } },
      ...(query.brand ? { brand: { isActive: true, slug: query.brand } } : {}),
      ...(category ? { categoryId: category.id } : {}),
      ...(query.q
        ? {
            OR: [
              { normalizedSearch: { contains: query.q } },
              { brand: { normalizedName: { contains: query.q } } },
              { category: { normalizedName: { contains: query.q } } },
              { variants: { some: { isActive: true, normalizedSearch: { contains: query.q } } } },
            ],
          }
        : {}),
    };
    const orderBy: Prisma.ProductOrderByWithRelationInput[] = query.sort === 'price-asc'
      ? [{ lowestPriceRial: 'asc' }, { updatedAt: 'desc' }]
      : query.sort === 'price-desc'
        ? [{ lowestPriceRial: 'desc' }, { updatedAt: 'desc' }]
        : query.sort === 'title'
          ? [{ title: 'asc' }]
          : [{ updatedAt: 'desc' }];
    const skip = (query.page - 1) * query.pageSize;
    const records = await this.prisma.product.findMany({ where, include: PUBLIC_MEDIA_INCLUDE, orderBy, skip, take: query.pageSize });
    const total = await this.prisma.product.count({ where });
    const availabilityByVariant = this.availability
      ? await this.availability.forVariants(records.flatMap((record) => record.variants.map((variant) => variant.id)))
      : new Map<string, AvailabilityStatus>();
    const items = records.map((record) => this.toPublicProduct(record, availabilityByVariant));
    return {
      items,
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
      filters: {
        q: query.q ?? '',
        brand: query.brand ?? null,
        category: query.category ?? null,
        sort: query.sort,
      },
      dataNotice: 'فهرست این محیط حاوی دادهٔ ساختگی است؛ برای خرید واقعی یا استعلام موجودی استفاده نشود.',
    };
  }

  async getPublicProduct(slug: string) {
    const record = await this.prisma.product.findFirst({
      where: { slug, ...PUBLISHED_NOW, variants: { some: { isActive: true, priceRial: { not: null }, OR: [{ priceValidUntil: null }, { priceValidUntil: { gt: new Date() } }] } } },
      include: PUBLIC_MEDIA_INCLUDE,
    });
    if (!record) throw new NotFoundException('The requested product was not found.');
    const availabilityByVariant = this.availability
      ? await this.availability.forVariants(record.variants.map((variant) => variant.id))
      : new Map<string, AvailabilityStatus>();
    return this.toPublicProduct(record, availabilityByVariant);
  }

  async listPublicBrands() {
    const records = await this.prisma.brand.findMany({
      where: { isActive: true, products: { some: { ...PUBLISHED_NOW, variants: { some: { isActive: true, priceRial: { not: null } } } } } },
      orderBy: { name: 'asc' },
      select: {
        name: true,
        slug: true,
        description: true,
        _count: { select: { products: { where: { ...PUBLISHED_NOW } } } },
      },
    });
    return { items: records.map(({ _count, ...brand }) => ({ ...brand, productCount: _count.products })) };
  }

  async listPublicCategories() {
    const records = await this.prisma.category.findMany({
      where: { isActive: true, products: { some: { ...PUBLISHED_NOW, variants: { some: { isActive: true, priceRial: { not: null } } } } } },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        parent: { select: { name: true, slug: true } },
        _count: { select: { products: { where: PUBLISHED_NOW } } },
      },
    });
    return {
      items: records.map(({ id, name, slug, description, parent, _count }) => ({
        id,
        name,
        slug,
        description,
        parent,
        productCount: _count.products,
      })),
    };
  }

  async listPublicFilters(categorySlug?: string) {
    const category = categorySlug ? await this.prisma.category.findUnique({ where: { slug: categorySlug }, select: { id: true } }) : null;
    if (categorySlug && !category) throw new NotFoundException('The requested catalog category was not found.');
    const definitions = await this.prisma.specificationDefinition.findMany({
      where: {
        isActive: true,
        isFilterable: true,
        ...(category ? { categories: { some: { categoryId: category.id } } } : {}),
      },
      orderBy: [{ groupKey: 'asc' }, { sortOrder: 'asc' }, { label: 'asc' }],
      select: { id: true, key: true, label: true, groupKey: true, valueType: true, unitCode: true },
    });
    const items = await Promise.all(definitions.map(async (definition) => {
      const values = await this.prisma.productSpecification.findMany({
        where: {
          definitionId: definition.id,
          variant: {
            isActive: true,
            priceRial: { not: null },
            OR: [{ priceValidUntil: null }, { priceValidUntil: { gt: new Date() } }],
            product: { ...PUBLISHED_NOW, ...(category ? { categoryId: category.id } : {}) },
          },
        },
        select: { valueText: true, valueInteger: true, valueDecimal: true, valueBoolean: true },
        take: 500,
      });
      const options = [...new Set(values.map((value) => value.valueText ?? value.valueInteger?.toString() ?? value.valueDecimal?.toString() ?? (value.valueBoolean === null ? null : String(value.valueBoolean))).filter((value): value is string => value !== null))].sort((a, b) => a.localeCompare(b, 'fa'));
      return { key: definition.key, label: definition.label, groupKey: definition.groupKey, valueType: definition.valueType, unitCode: definition.unitCode, options };
    }));
    return { items };
  }

  async getPublicMedia(mediaId: string) {
    const media = await this.prisma.mediaAsset.findFirst({
      where: { id: mediaId, product: { ...PUBLISHED_NOW } },
      select: { id: true, mimeType: true, sizeBytes: true, width: true, height: true, altText: true, localAssetPath: true },
    });
    if (!media) throw new NotFoundException('The requested media was not found.');
    return media;
  }

  async listAdminProducts(params: { status?: CatalogPublicationStatus; q?: string; page: number; pageSize: number }) {
    const where: Prisma.ProductWhereInput = {
      ...(params.status ? { publicationStatus: params.status } : {}),
      ...(params.q ? { normalizedSearch: { contains: normalizeSearch(params.q) } } : {}),
    };
    const records = await this.prisma.product.findMany({
      where,
      include: PRODUCT_ADMIN_INCLUDE,
      orderBy: [{ updatedAt: 'desc' }],
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
    });
    const total = await this.prisma.product.count({ where });
    return {
      items: records.map((record) => this.toAdminProduct(record)),
      pagination: { page: params.page, pageSize: params.pageSize, total, totalPages: Math.ceil(total / params.pageSize) },
    };
  }

  async getAdminProduct(productId: string) {
    const record = await this.prisma.product.findUnique({ where: { id: productId }, include: PRODUCT_ADMIN_INCLUDE });
    if (!record) throw new NotFoundException('The requested catalog record was not found.');
    return this.toAdminProduct(record);
  }

  async createProduct(dto: CreateProductDto, actorId: string) {
    const productId = await this.prisma.$transaction(async (tx) => {
      const brand = await tx.brand.findUnique({ where: { id: dto.brandId } });
      const category = await tx.category.findUnique({ where: { id: dto.categoryId } });
      if (!brand?.isActive) throw new BadRequestException('Select an active brand.');
      if (!category?.isActive) throw new BadRequestException('Select an active category.');
      const slug = await uniqueSlug(tx.product, dto.slug, dto.title);
      const variantData = await this.buildVariantData(tx, category.id, dto.variants, dto.variants.length);
      const product = await tx.product.create({
        data: {
          brandId: brand.id,
          categoryId: category.id,
          title: dto.title.trim(),
          slug,
          modelName: dto.modelName.trim(),
          shortDescription: dto.shortDescription.trim(),
          description: dto.description.trim(),
          seoTitle: dto.seoTitle?.trim(),
          seoDescription: dto.seoDescription?.trim(),
          normalizedSearch: normalizedProductSearch([dto.title, dto.modelName, dto.shortDescription, brand.name, category.name]),
          createdById: actorId,
          publicationStatus: CatalogPublicationStatus.DRAFT,
          variants: { create: variantData },
        },
      });
      const variants = await tx.productVariant.findMany({ where: { productId: product.id }, select: { id: true, priceRial: true } });
      for (const variant of variants) {
        if (variant.priceRial === null) continue;
        await tx.priceVersion.create({
          data: {
            variantId: variant.id,
            version: 1,
            amountRial: variant.priceRial,
            currencyCode: 'IRR',
            reason: 'Initial catalog price entered by an administrator',
            source: 'admin-entry',
            actorId,
          },
        });
      }
      const minPrice = variants.map((variant) => variant.priceRial).filter((price): price is bigint => price !== null).sort((a, b) => a < b ? -1 : a > b ? 1 : 0)[0] ?? null;
      await tx.product.update({ where: { id: product.id }, data: { lowestPriceRial: minPrice } });
      await appendAudit(tx, {
        actorId,
        action: 'PRODUCT_CREATED',
        targetType: 'Product',
        targetId: product.id,
        afterData: {
          title: product.title,
          slug: product.slug,
          status: product.publicationStatus,
          variantCount: variants.length,
          syntheticDemo: true,
        },
      });
      return product.id;
    });
    return this.getAdminProduct(productId);
  }

  async updateProduct(productId: string, dto: UpdateProductDto, actorId: string) {
    if (dto.variants !== undefined) throw new BadRequestException('Use the variant-specific routes to change variants.');
    const updatedProductId = await this.prisma.$transaction(async (tx) => {
      const current = await tx.product.findUnique({ where: { id: productId } });
      if (!current) throw new NotFoundException('The requested catalog record was not found.');
      const brand = await tx.brand.findUnique({ where: { id: dto.brandId ?? current.brandId } });
      const category = await tx.category.findUnique({ where: { id: dto.categoryId ?? current.categoryId } });
      if (!brand?.isActive) throw new BadRequestException('Select an active brand.');
      if (!category?.isActive) throw new BadRequestException('Select an active category.');
      const slug = dto.slug ? await uniqueSlug(tx.product, dto.slug, dto.title ?? current.title, current.slug) : current.slug;
      const nextTitle = dto.title?.trim() ?? current.title;
      const nextModelName = dto.modelName?.trim() ?? current.modelName;
      const nextShortDescription = dto.shortDescription?.trim() ?? current.shortDescription;
      const search = normalizedProductSearch([nextTitle, nextModelName, nextShortDescription, brand.name, category.name]);
      const before = { title: current.title, slug: current.slug, brandId: current.brandId, categoryId: current.categoryId, status: current.publicationStatus };
      const nextStatus = current.publicationStatus === CatalogPublicationStatus.PUBLISHED || current.publicationStatus === CatalogPublicationStatus.IN_REVIEW
        ? CatalogPublicationStatus.DRAFT
        : current.publicationStatus;
      const updated = await tx.product.update({
        where: { id: productId },
        data: {
          ...(dto.brandId ? { brandId: brand.id } : {}),
          ...(dto.categoryId ? { categoryId: category.id } : {}),
          ...(dto.title !== undefined ? { title: nextTitle } : {}),
          ...(dto.modelName !== undefined ? { modelName: nextModelName } : {}),
          ...(dto.shortDescription !== undefined ? { shortDescription: nextShortDescription } : {}),
          ...(dto.description !== undefined ? { description: dto.description.trim() } : {}),
          ...(dto.seoTitle !== undefined ? { seoTitle: dto.seoTitle?.trim() || null } : {}),
          ...(dto.seoDescription !== undefined ? { seoDescription: dto.seoDescription?.trim() || null } : {}),
          slug,
          normalizedSearch: search,
          publicationStatus: nextStatus,
          publishedAt: nextStatus === CatalogPublicationStatus.DRAFT ? null : current.publishedAt,
          publishedById: nextStatus === CatalogPublicationStatus.DRAFT ? null : current.publishedById,
        },
      });
      await appendAudit(tx, {
        actorId,
        action: 'PRODUCT_UPDATED',
        targetType: 'Product',
        targetId: productId,
        beforeData: before,
        afterData: { title: updated.title, slug: updated.slug, brandId: updated.brandId, categoryId: updated.categoryId, status: updated.publicationStatus },
      });
      return updated.id;
    });
    return this.getAdminProduct(updatedProductId);
  }

  async updateVariantSpecifications(productId: string, variantId: string, dto: UpdateVariantSpecificationsDto, actorId: string) {
    const updatedProductId = await this.prisma.$transaction(async (tx) => {
      const variant = await tx.productVariant.findFirst({ where: { id: variantId, productId } });
      if (!variant) throw new NotFoundException('The requested variant was not found.');
      const product = await tx.product.findUnique({ where: { id: productId } });
      if (!product) throw new NotFoundException('The requested catalog record was not found.');
      const specs = await this.buildSpecificationData(tx, product.categoryId, dto.specifications ?? []);
      const previousSpecificationCount = await tx.productSpecification.count({ where: { variantId } });
      await tx.productSpecification.deleteMany({ where: { variantId } });
      if (specs.length) await tx.productSpecification.createMany({ data: specs.map((spec) => ({ ...spec, variantId })) });
      const searchParts = await tx.productSpecification.findMany({ where: { variantId }, select: { valueText: true, valueInteger: true, valueDecimal: true, definition: { select: { label: true } } } });
      const variantSearch = normalizedProductSearch([
        variant.sku,
        variant.partNumber,
        variant.label,
        ...searchParts.map((spec) => `${spec.definition.label} ${spec.valueText ?? spec.valueInteger?.toString() ?? spec.valueDecimal?.toString() ?? ''}`),
      ]);
      await tx.productVariant.update({ where: { id: variantId }, data: { normalizedSearch: variantSearch } });
      const status = product.publicationStatus === CatalogPublicationStatus.PUBLISHED || product.publicationStatus === CatalogPublicationStatus.IN_REVIEW
        ? CatalogPublicationStatus.DRAFT
        : product.publicationStatus;
      await tx.product.update({ where: { id: productId }, data: { publicationStatus: status, publishedAt: status === CatalogPublicationStatus.DRAFT ? null : product.publishedAt, publishedById: status === CatalogPublicationStatus.DRAFT ? null : product.publishedById } });
      await appendAudit(tx, {
        actorId,
        action: 'VARIANT_SPECIFICATIONS_UPDATED',
        targetType: 'ProductVariant',
        targetId: variantId,
        beforeData: { specificationCount: previousSpecificationCount },
        afterData: { specificationCount: specs.length, parentStatus: status },
      });
      return product.id;
    });
    return this.getAdminProduct(updatedProductId);
  }

  async addVariant(productId: string, dto: CreateVariantDto, actorId: string) {
    const updatedProductId = await this.prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: productId } });
      if (!product) throw new NotFoundException('The requested catalog record was not found.');
      const [variantData] = await this.buildVariantData(tx, product.categoryId, [{ ...dto, isDefault: dto.isDefault ?? false }], 1);
      const variant = await tx.productVariant.create({ data: { ...variantData, productId } });
      if (variant.priceRial !== null) {
        await tx.priceVersion.create({ data: { variantId: variant.id, version: 1, amountRial: variant.priceRial, currencyCode: 'IRR', reason: 'Initial catalog price entered by an administrator', source: 'admin-entry', actorId } });
      }
      const minPrice = await tx.productVariant.aggregate({ where: { productId, isActive: true, priceRial: { not: null } }, _min: { priceRial: true } });
      const status = product.publicationStatus === CatalogPublicationStatus.PUBLISHED || product.publicationStatus === CatalogPublicationStatus.IN_REVIEW ? CatalogPublicationStatus.DRAFT : product.publicationStatus;
      await tx.product.update({ where: { id: productId }, data: { lowestPriceRial: minPrice._min.priceRial, publicationStatus: status, publishedAt: status === CatalogPublicationStatus.DRAFT ? null : product.publishedAt, publishedById: status === CatalogPublicationStatus.DRAFT ? null : product.publishedById } });
      await appendAudit(tx, { actorId, action: 'VARIANT_CREATED', targetType: 'ProductVariant', targetId: variant.id, afterData: { productId, sku: variant.sku, isDefault: variant.isDefault, parentStatus: status } });
      return product.id;
    });
    return this.getAdminProduct(updatedProductId);
  }

  async changeVariantPrice(productId: string, variantId: string, dto: PriceChangeDto, actorId: string) {
    const amountRial = tomanToRial(dto.priceToman);
    if (amountRial <= 0n) throw new BadRequestException('A catalog price must be greater than zero.');
    if (dto.validUntil && new Date(dto.validUntil).getTime() <= Date.now()) throw new BadRequestException('validUntil must be in the future.');
    const updatedProductId = await this.prisma.$transaction(async (tx) => {
      const variant = await tx.productVariant.findFirst({ where: { id: variantId, productId } });
      if (!variant) throw new NotFoundException('The requested variant was not found.');
      const latest = await tx.priceVersion.aggregate({ where: { variantId }, _max: { version: true } });
      const version = (latest._max.version ?? 0) + 1;
      await tx.productVariant.update({
        where: { id: variantId },
        data: { priceRial: amountRial, priceCurrencyCode: 'IRR', priceUpdatedAt: new Date(), priceValidUntil: dto.validUntil ? new Date(dto.validUntil) : null },
      });
      await tx.priceVersion.create({
        data: { variantId, version, amountRial, currencyCode: 'IRR', validUntil: dto.validUntil ? new Date(dto.validUntil) : null, reason: dto.reason.trim(), source: 'admin-entry', actorId },
      });
      const minimum = await tx.productVariant.aggregate({
        where: { productId, isActive: true, priceRial: { not: null }, OR: [{ priceValidUntil: null }, { priceValidUntil: { gt: new Date() } }] },
        _min: { priceRial: true },
      });
      await tx.product.update({ where: { id: productId }, data: { lowestPriceRial: minimum._min.priceRial } });
      await appendAudit(tx, {
        actorId,
        action: 'VARIANT_PRICE_CHANGED',
        targetType: 'ProductVariant',
        targetId: variantId,
        reason: dto.reason.trim(),
        beforeData: { amountRial: variant.priceRial?.toString() ?? null, currency: variant.priceCurrencyCode },
        afterData: { amountRial: amountRial.toString(), currency: 'IRR', version },
      });
      return productId;
    });
    return this.getAdminProduct(updatedProductId);
  }

  async submitForReview(productId: string, actorId: string, reason?: string) {
    return this.transitionProduct(productId, actorId, 'submit', reason);
  }

  async publishProduct(productId: string, actorId: string, reason?: string) {
    return this.transitionProduct(productId, actorId, 'publish', reason);
  }

  async archiveProduct(productId: string, actorId: string, reason?: string) {
    return this.transitionProduct(productId, actorId, 'archive', reason);
  }

  private async transitionProduct(productId: string, actorId: string, transition: 'submit' | 'publish' | 'archive', reason?: string) {
    const updatedProductId = await this.prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: productId } });
      if (!product) throw new NotFoundException('The requested catalog record was not found.');
      const beforeStatus = product.publicationStatus;
      let nextStatus: CatalogPublicationStatus;
      let publishedAt = product.publishedAt;
      let publishedById = product.publishedById;

      if (transition === 'submit') {
        if (product.publicationStatus !== CatalogPublicationStatus.DRAFT && product.publicationStatus !== CatalogPublicationStatus.ARCHIVED) {
          throw new ConflictException('Only draft or archived catalog entries can be submitted for review.');
        }
        await this.assertPublicationReady(tx, productId);
        nextStatus = CatalogPublicationStatus.IN_REVIEW;
        publishedAt = null;
        publishedById = null;
      } else if (transition === 'publish') {
        if (product.publicationStatus !== CatalogPublicationStatus.IN_REVIEW) {
          throw new ConflictException('A product must be in review before it can be published.');
        }
        await this.assertPublicationReady(tx, productId);
        nextStatus = CatalogPublicationStatus.PUBLISHED;
        publishedAt = new Date();
        publishedById = actorId;
      } else {
        if (product.publicationStatus === CatalogPublicationStatus.ARCHIVED) {
          throw new ConflictException('The product is already archived.');
        }
        nextStatus = CatalogPublicationStatus.ARCHIVED;
        publishedAt = null;
        publishedById = null;
      }

      await tx.product.update({ where: { id: productId }, data: { publicationStatus: nextStatus, publishedAt, publishedById } });
      await appendAudit(tx, {
        actorId,
        action: transition === 'submit' ? 'PRODUCT_SUBMITTED_FOR_REVIEW' : transition === 'publish' ? 'PRODUCT_PUBLISHED' : 'PRODUCT_ARCHIVED',
        targetType: 'Product',
        targetId: productId,
        reason: reason?.trim() || undefined,
        beforeData: { status: beforeStatus },
        afterData: { status: nextStatus, publishedAt: publishedAt?.toISOString() ?? null },
      });
      return product.id;
    });
    return this.getAdminProduct(updatedProductId);
  }

  async listAdminBrands() {
    const items = await this.prisma.brand.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { products: true } } } });
    return { items: items.map(({ _count, ...brand }) => ({ ...brand, productCount: _count.products })) };
  }

  async listAdminCategories() {
    const items = await this.prisma.category.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], include: { parent: { select: { id: true, name: true, slug: true } }, specifications: { include: { definition: true }, orderBy: { sortOrder: 'asc' } }, _count: { select: { products: true } } } });
    return { items: items.map(({ _count, ...category }) => ({ ...category, productCount: _count.products })) };
  }

  async createBrand(dto: CreateBrandDto, actorId: string) {
    const slug = await uniqueSlug(this.prisma.brand, dto.slug, dto.name);
    try {
      const brand = await this.prisma.$transaction(async (tx) => {
        const created = await tx.brand.create({ data: { name: dto.name.trim(), slug, description: dto.description?.trim(), normalizedName: normalizeSearch(dto.name), isActive: true } });
        await appendAudit(tx, { actorId, action: 'BRAND_CREATED', targetType: 'Brand', targetId: created.id, afterData: { name: created.name, slug: created.slug, isActive: created.isActive } });
        return created;
      });
      return { id: brand.id, name: brand.name, slug: brand.slug, description: brand.description, isActive: brand.isActive, updatedAt: brand.updatedAt.toISOString() };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('A brand with this name or slug already exists.');
      throw error;
    }
  }

  async updateBrand(brandId: string, dto: UpdateBrandDto, actorId: string) {
    const current = await this.prisma.brand.findUnique({ where: { id: brandId } });
    if (!current) throw new NotFoundException('The requested brand was not found.');
    const slug = dto.slug ? await uniqueSlug(this.prisma.brand, dto.slug, dto.name ?? current.name, current.slug) : current.slug;
    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        const saved = await tx.brand.update({ where: { id: brandId }, data: {
          ...(dto.name !== undefined ? { name: dto.name.trim(), normalizedName: normalizeSearch(dto.name) } : {}),
          ...(dto.description !== undefined ? { description: dto.description?.trim() || null } : {}),
          ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
          slug,
        } });
        await appendAudit(tx, { actorId, action: 'BRAND_UPDATED', targetType: 'Brand', targetId: brandId, beforeData: { name: current.name, slug: current.slug, isActive: current.isActive }, afterData: { name: saved.name, slug: saved.slug, isActive: saved.isActive } });
        return saved;
      });
      return { id: updated.id, name: updated.name, slug: updated.slug, description: updated.description, isActive: updated.isActive, updatedAt: updated.updatedAt.toISOString() };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('A brand with this name or slug already exists.');
      throw error;
    }
  }

  async createCategory(dto: CreateCategoryDto, actorId: string) {
    const slug = await uniqueSlug(this.prisma.category, dto.slug, dto.name);
    if (dto.parentId) await this.assertCategoryParentAllowed(this.prisma, dto.parentId);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const created = await tx.category.create({ data: {
          name: dto.name.trim(), slug, description: dto.description?.trim(), parentId: dto.parentId,
          sortOrder: dto.sortOrder ?? 0, isActive: true, normalizedName: normalizeSearch(dto.name),
        } });
        await appendAudit(tx, { actorId, action: 'CATEGORY_CREATED', targetType: 'Category', targetId: created.id, afterData: { name: created.name, slug: created.slug, parentId: created.parentId, isActive: created.isActive } });
        return { id: created.id, name: created.name, slug: created.slug, description: created.description, parentId: created.parentId, sortOrder: created.sortOrder, isActive: created.isActive };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('A category with this name or slug already exists.');
      throw error;
    }
  }

  async updateCategory(categoryId: string, dto: UpdateCategoryDto, actorId: string) {
    const current = await this.prisma.category.findUnique({ where: { id: categoryId } });
    if (!current) throw new NotFoundException('The requested category was not found.');
    if (dto.parentId) await this.assertCategoryParentAllowed(this.prisma, dto.parentId, categoryId);
    const slug = dto.slug ? await uniqueSlug(this.prisma.category, dto.slug, dto.name ?? current.name, current.slug) : current.slug;
    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        const saved = await tx.category.update({ where: { id: categoryId }, data: {
          ...(dto.name !== undefined ? { name: dto.name.trim(), normalizedName: normalizeSearch(dto.name) } : {}),
          ...(dto.description !== undefined ? { description: dto.description?.trim() || null } : {}),
          ...(dto.parentId !== undefined ? { parentId: dto.parentId || null } : {}),
          ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
          ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
          slug,
        } });
        await appendAudit(tx, { actorId, action: 'CATEGORY_UPDATED', targetType: 'Category', targetId: categoryId, beforeData: { name: current.name, slug: current.slug, parentId: current.parentId, isActive: current.isActive }, afterData: { name: saved.name, slug: saved.slug, parentId: saved.parentId, isActive: saved.isActive } });
        return saved;
      });
      return { id: updated.id, name: updated.name, slug: updated.slug, description: updated.description, parentId: updated.parentId, sortOrder: updated.sortOrder, isActive: updated.isActive };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('A category with this name or slug already exists.');
      throw error;
    }
  }

  async setCategorySpecifications(categoryId: string, dto: SetCategorySpecificationsDto, actorId: string) {
    const current = await this.prisma.category.findUnique({ where: { id: categoryId }, include: { specifications: true } });
    if (!current) throw new NotFoundException('The requested category was not found.');
    const links = dto.links ?? [];
    const ids = links.map((link) => link.definitionId);
    if (new Set(ids).size !== ids.length) throw new BadRequestException('A specification can be linked to a category only once.');
    const definitions = ids.length ? await this.prisma.specificationDefinition.findMany({ where: { id: { in: ids }, isActive: true }, select: { id: true } }) : [];
    if (definitions.length !== ids.length) throw new BadRequestException('All linked specification definitions must exist and be active.');
    await this.prisma.$transaction(async (tx) => {
      await tx.categorySpecification.deleteMany({ where: { categoryId } });
      if (links.length) await tx.categorySpecification.createMany({ data: links.map((link: CategorySpecificationLinkDto, index) => ({ categoryId, definitionId: link.definitionId, isRequired: link.isRequired ?? false, sortOrder: link.sortOrder ?? index })) });
      await appendAudit(tx, { actorId, action: 'CATEGORY_SPECIFICATIONS_UPDATED', targetType: 'Category', targetId: categoryId, beforeData: { specificationIds: current.specifications.map((item) => item.definitionId) }, afterData: { specificationIds: ids } });
    });
    return this.listAdminCategories();
  }

  async createSpecificationDefinition(dto: CreateSpecificationDefinitionDto, actorId: string) {
    const options = dto.enumOptions ?? null;
    this.assertEnumOptions(dto.valueType, options);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const created = await tx.specificationDefinition.create({ data: {
          key: dto.key,
          label: dto.label.trim(),
          groupKey: dto.groupKey,
          valueType: dto.valueType,
          unitCode: dto.unitCode,
          isSearchable: dto.isSearchable ?? true,
          isFilterable: dto.isFilterable ?? false,
          enumOptions: options === null ? Prisma.DbNull : options as Prisma.InputJsonValue,
          sortOrder: dto.sortOrder ?? 0,
          isActive: true,
        } });
        await appendAudit(tx, { actorId, action: 'SPECIFICATION_DEFINITION_CREATED', targetType: 'SpecificationDefinition', targetId: created.id, afterData: { key: created.key, label: created.label, valueType: created.valueType, isFilterable: created.isFilterable } });
        return created;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('A specification definition with this key already exists.');
      throw error;
    }
  }

  async updateSpecificationDefinition(definitionId: string, dto: UpdateSpecificationDefinitionDto, actorId: string) {
    const current = await this.prisma.specificationDefinition.findUnique({ where: { id: definitionId } });
    if (!current) throw new NotFoundException('The requested specification definition was not found.');
    const options = dto.enumOptions ?? (Array.isArray(current.enumOptions) ? current.enumOptions.filter((item): item is string => typeof item === 'string') : null);
    this.assertEnumOptions(current.valueType, options);
    return this.prisma.$transaction(async (tx) => {
      const saved = await tx.specificationDefinition.update({ where: { id: definitionId }, data: {
        ...(dto.label !== undefined ? { label: dto.label.trim() } : {}),
        ...(dto.groupKey !== undefined ? { groupKey: dto.groupKey } : {}),
        ...(dto.unitCode !== undefined ? { unitCode: dto.unitCode || null } : {}),
        ...(dto.isSearchable !== undefined ? { isSearchable: dto.isSearchable } : {}),
        ...(dto.isFilterable !== undefined ? { isFilterable: dto.isFilterable } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
        ...(dto.enumOptions !== undefined ? { enumOptions: dto.enumOptions as Prisma.InputJsonValue } : {}),
      } });
      await appendAudit(tx, { actorId, action: 'SPECIFICATION_DEFINITION_UPDATED', targetType: 'SpecificationDefinition', targetId: definitionId, beforeData: { label: current.label, isActive: current.isActive, isFilterable: current.isFilterable }, afterData: { label: saved.label, isActive: saved.isActive, isFilterable: saved.isFilterable } });
      return saved;
    });
  }

  async listAdminSpecificationDefinitions() {
    const items = await this.prisma.specificationDefinition.findMany({ orderBy: [{ groupKey: 'asc' }, { sortOrder: 'asc' }, { label: 'asc' }], include: { categories: { include: { category: { select: { id: true, name: true, slug: true } } } } } });
    return { items };
  }

  async listAdminAudit(params: { targetType?: string; targetId?: string; page: number; pageSize: number }) {
    const where = {
      ...(params.targetType ? { targetType: params.targetType } : {}),
      ...(params.targetId ? { targetId: params.targetId } : {}),
    };
    const items = await this.prisma.auditEvent.findMany({ where, include: { actor: { select: { email: true, role: true } } }, orderBy: { createdAt: 'desc' }, skip: (params.page - 1) * params.pageSize, take: params.pageSize });
    const total = await this.prisma.auditEvent.count({ where });
    return { items, pagination: { page: params.page, pageSize: params.pageSize, total, totalPages: Math.ceil(total / params.pageSize) } };
  }

  async checkAdminPermission(role: AdminRole) {
    return { role, permissions: ADMIN_PERMISSIONS[role] };
  }

  private async assertCategoryParentAllowed(client: PrismaService | Prisma.TransactionClient, parentId: string, categoryId?: string): Promise<void> {
    if (categoryId && parentId === categoryId) throw new BadRequestException('A category cannot be its own parent.');
    let cursor = await client.category.findUnique({ where: { id: parentId }, select: { id: true, parentId: true } });
    if (!cursor) throw new BadRequestException('The selected parent category does not exist.');
    let depth = 1;
    while (cursor.parentId) {
      if (cursor.parentId === categoryId) throw new BadRequestException('A category cannot be moved beneath one of its descendants.');
      cursor = await client.category.findUnique({ where: { id: cursor.parentId }, select: { id: true, parentId: true } });
      if (!cursor) throw new BadRequestException('The category tree contains a missing parent.');
      depth += 1;
      if (depth > 8) throw new BadRequestException('Category nesting is limited to eight levels.');
    }
    if (categoryId && cursor.id === categoryId) throw new BadRequestException('A category cannot be moved beneath one of its descendants.');
  }

  private assertEnumOptions(valueType: SpecificationValueType, options: string[] | null): void {
    if (valueType === SpecificationValueType.ENUM && (!options || options.length === 0)) {
      throw new BadRequestException('ENUM specification definitions require at least one allowed option.');
    }
    if (!options) return;
    if (new Set(options).size !== options.length) throw new BadRequestException('Specification options must be unique.');
    if (valueType === SpecificationValueType.INTEGER && options.some((value) => !/^-?\d{1,18}$/.test(value))) {
      throw new BadRequestException('INTEGER specification options must be exact integers.');
    }
    if (valueType === SpecificationValueType.DECIMAL && options.some((value) => !/^-?\d{1,16}(?:\.\d{1,8})?$/.test(value))) {
      throw new BadRequestException('DECIMAL specification options must be exact decimal strings.');
    }
  }

  private async buildVariantData(tx: Prisma.TransactionClient, categoryId: string, variants: CreateVariantDto[], declaredCount: number) {
    const defaultFlags = variants.map((variant, index) => variant.isDefault ?? (declaredCount === 1 || index === 0));
    if (defaultFlags.filter(Boolean).length > 1) throw new BadRequestException('A product may have only one default variant.');
    const seenSkus = new Set<string>();
    const created: Prisma.ProductVariantCreateWithoutProductInput[] = [];
    for (let index = 0; index < variants.length; index += 1) {
      const variant = variants[index];
      const sku = variant.sku.trim().toUpperCase();
      if (seenSkus.has(sku)) throw new BadRequestException(`Duplicate SKU within product: ${sku}.`);
      seenSkus.add(sku);
      const specs = await this.buildSpecificationData(tx, categoryId, variant.specifications ?? []);
      const priceRial = variant.priceToman ? tomanToRial(variant.priceToman) : null;
      if (priceRial !== null && priceRial <= 0n) throw new BadRequestException('A catalog price must be greater than zero.');
      created.push({
        sku,
        partNumber: variant.partNumber?.trim() || null,
        label: variant.label.trim(),
        isActive: variant.isActive ?? true,
        isDefault: defaultFlags[index],
        priceRial,
        priceCurrencyCode: 'IRR',
        priceUpdatedAt: priceRial === null ? null : new Date(),
        normalizedSearch: normalizedProductSearch([sku, variant.partNumber, variant.label, ...specs.map((spec) => spec.valueText ?? spec.valueInteger?.toString() ?? spec.valueDecimal?.toString() ?? '')]),
        specifications: {
          create: specs.map(({ definitionId, ...fields }) => ({ definition: { connect: { id: definitionId } }, ...fields })),
        },
      });
    }
    return created;
  }

  private async buildSpecificationData(tx: Prisma.TransactionClient, categoryId: string, inputs: SpecificationInput[]): Promise<BuiltSpecificationRow[]> {
    const seen = new Set<string>();
    const result: BuiltSpecificationRow[] = [];
    const applicable = await tx.categorySpecification.findMany({ where: { categoryId }, include: { definition: true } });
    const byKey = new Map(applicable.map((link) => [link.definition.key, link]));
    for (const input of inputs) {
      if (seen.has(input.key)) throw new BadRequestException(`Duplicate specification: ${input.key}.`);
      seen.add(input.key);
      const link = byKey.get(input.key);
      if (!link || !link.definition.isActive) throw new BadRequestException(`Specification ${input.key} is not assigned to this category.`);
      const typed = typedSpecificationValue(link.definition.valueType, input.value, link.definition.enumOptions, input.key);
      result.push({
        definitionId: link.definition.id,
        valueText: typed.valueText ?? null,
        valueInteger: typed.valueInteger ?? null,
        valueDecimal: typed.valueDecimal ?? null,
        valueBoolean: typed.valueBoolean ?? null,
        unitCode: link.definition.unitCode,
        source: input.source?.trim() || 'admin-entry',
        verificationStatus: VerificationStatus.UNVERIFIED,
      });
    }
    return result;
  }

  private async assertPublicationReady(tx: Prisma.TransactionClient, productId: string): Promise<void> {
    const product = await tx.product.findUnique({ where: { id: productId } });
    if (!product) throw new NotFoundException('The requested catalog record was not found.');
    const problems: string[] = [];
    if (!product.title.trim() || !product.modelName.trim() || !product.shortDescription.trim() || !product.description.trim()) problems.push('Product title, model, short description, and description are required.');

    const brand = await tx.brand.findUnique({ where: { id: product.brandId }, select: { isActive: true } });
    if (!brand?.isActive) problems.push('The selected brand is inactive.');
    const category = await tx.category.findUnique({ where: { id: product.categoryId }, select: { isActive: true } });
    if (!category?.isActive) problems.push('The selected category is inactive.');

    const activeVariants = await tx.productVariant.findMany({
      where: { productId, isActive: true },
      select: { id: true, sku: true, isDefault: true, priceRial: true, priceCurrencyCode: true, priceValidUntil: true },
    });
    if (!activeVariants.length) problems.push('At least one active variant is required.');
    if (activeVariants.filter((variant) => variant.isDefault).length !== 1) problems.push('Exactly one active variant must be marked as the default.');
    if (activeVariants.some((variant) => variant.priceRial === null || variant.priceRial <= 0n || variant.priceCurrencyCode !== 'IRR')) problems.push('Every active variant needs a positive, exact IRR catalog price.');

    const media = await tx.mediaAsset.findFirst({ where: { productId, altText: { not: '' } }, select: { id: true, altText: true } });
    if (!media?.altText.trim()) problems.push('At least one image with alt text is required before publication.');

    const requiredLinks = await tx.categorySpecification.findMany({
      where: { categoryId: product.categoryId, isRequired: true, definition: { isActive: true } },
      select: { definitionId: true },
    });
    const requiredDefinitions = requiredLinks.length
      ? await tx.specificationDefinition.findMany({ where: { id: { in: requiredLinks.map((link) => link.definitionId) } }, select: { id: true, label: true } })
      : [];
    const labelById = new Map(requiredDefinitions.map((definition) => [definition.id, definition.label]));
    const variantIds = activeVariants.map((variant) => variant.id);
    const specificationRows = variantIds.length
      ? await tx.productSpecification.findMany({ where: { variantId: { in: variantIds } }, select: { variantId: true, definitionId: true } })
      : [];
    const specificationIdsByVariant = new Map<string, Set<string>>();
    for (const row of specificationRows) {
      const ids = specificationIdsByVariant.get(row.variantId) ?? new Set<string>();
      ids.add(row.definitionId);
      specificationIdsByVariant.set(row.variantId, ids);
    }
    const now = new Date();
    for (const variant of activeVariants) {
      const present = specificationIdsByVariant.get(variant.id) ?? new Set<string>();
      for (const link of requiredLinks) {
        if (!present.has(link.definitionId)) problems.push(`Variant ${variant.sku} is missing required specification: ${labelById.get(link.definitionId) ?? 'Unknown specification'}.`);
      }
      if (variant.priceValidUntil && variant.priceValidUntil <= now) problems.push(`Variant ${variant.sku} has an expired catalog price.`);
    }
    if (problems.length) throw new BadRequestException({ code: 'PUBLICATION_VALIDATION_FAILED', message: problems });
  }

  private toPublicProduct(record: PublicProductRecord, availabilityByVariant: Map<string, AvailabilityStatus> = new Map()) {
    const now = new Date();
    const activeVariants = record.variants.filter((variant) => variant.isActive && variant.priceRial !== null && (!variant.priceValidUntil || variant.priceValidUntil > now));
    const minPrice = activeVariants.map((variant) => variant.priceRial as bigint).sort((a, b) => a < b ? -1 : a > b ? 1 : 0)[0] ?? null;
    const maxPrice = activeVariants.map((variant) => variant.priceRial as bigint).sort((a, b) => a < b ? -1 : a > b ? 1 : 0).at(-1) ?? null;
    const toMedia = (media: Array<{ id: string; altText: string; mimeType: string; width: number; height: number; isPrimary: boolean; sortOrder: number }>) => media.map((item) => ({
      url: `/api/v1/catalog/media/${item.id}`,
      alt: item.altText,
      width: item.width,
      height: item.height,
      isPrimary: item.isPrimary,
      sortOrder: item.sortOrder,
    }));
    return {
      slug: record.slug,
      title: record.title,
      modelName: record.modelName,
      shortDescription: record.shortDescription,
      description: record.description,
      seo: { title: record.seoTitle ?? record.title, description: record.seoDescription ?? record.shortDescription },
      brand: record.brand,
      category: record.category,
      priceRange: minPrice !== null && maxPrice !== null ? { min: moneyView(minPrice), max: moneyView(maxPrice) } : null,
      availability: summarizeAvailability(activeVariants.map((variant) => availabilityByVariant.get(variant.id) ?? 'UNKNOWN')),
      variants: activeVariants.map((variant) => ({
        id: variant.id,
        availability: availabilityByVariant.get(variant.id) ?? 'UNKNOWN',
        label: variant.label,
        partNumber: variant.partNumber,
        isDefault: variant.isDefault,
        price: variant.priceRial === null ? null : moneyView(variant.priceRial),
        specifications: variant.specifications.map((spec) => ({
          key: spec.definition.key,
          label: spec.definition.label,
          group: spec.definition.groupKey,
          value: spec.valueText ?? spec.valueInteger?.toString() ?? spec.valueDecimal?.toString() ?? (spec.valueBoolean === null ? null : String(spec.valueBoolean)),
          unit: spec.unitCode,
          verified: spec.verificationStatus === VerificationStatus.VERIFIED,
        })),
        media: toMedia(variant.media),
      })),
      media: toMedia(record.media),
      dataNotice: 'نام، مشخصات و قیمت کاتالوگ نمونه ساختگی‌اند. وضعیت موجودی فقط از رکورد فیزیکی و سیاست‌های تأییدشدهٔ تازگی محاسبه می‌شود؛ دادهٔ کهنه یا نامعلوم قطعیت ایجاد نمی‌کند.',
      publishedAt: record.publishedAt?.toISOString() ?? null,
    };
  }

  private toAdminProduct(record: AdminProductRecord) {
    const money = (amount: bigint | null) => amount === null ? null : moneyView(amount);
    return {
      id: record.id,
      slug: record.slug,
      title: record.title,
      modelName: record.modelName,
      shortDescription: record.shortDescription,
      description: record.description,
      seoTitle: record.seoTitle,
      seoDescription: record.seoDescription,
      normalizedSearch: record.normalizedSearch,
      status: record.publicationStatus,
      publishedAt: record.publishedAt?.toISOString() ?? null,
      createdAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
      brand: { id: record.brand.id, name: record.brand.name, slug: record.brand.slug, isActive: record.brand.isActive },
      category: { id: record.category.id, name: record.category.name, slug: record.category.slug, isActive: record.category.isActive },
      variants: record.variants.map((variant) => ({
        id: variant.id,
        sku: variant.sku,
        partNumber: variant.partNumber,
        label: variant.label,
        isActive: variant.isActive,
        isDefault: variant.isDefault,
        price: money(variant.priceRial),
        priceValidUntil: variant.priceValidUntil?.toISOString() ?? null,
        specifications: variant.specifications.map((spec) => ({
          id: spec.id,
          definitionId: spec.definitionId,
          key: spec.definition.key,
          label: spec.definition.label,
          valueType: spec.definition.valueType,
          value: spec.valueText ?? spec.valueInteger?.toString() ?? spec.valueDecimal?.toString() ?? (spec.valueBoolean === null ? null : String(spec.valueBoolean)),
          unitCode: spec.unitCode,
          source: spec.source,
          verificationStatus: spec.verificationStatus,
        })),
        media: variant.media.map((media) => ({ id: media.id, url: `/api/v1/admin/catalog/media/${media.id}`, altText: media.altText, mimeType: media.mimeType, sizeBytes: media.sizeBytes, width: media.width, height: media.height, isPrimary: media.isPrimary, sortOrder: media.sortOrder })),
        priceHistory: variant.priceHistory.map((version) => ({ id: version.id, version: version.version, price: money(version.amountRial), currency: version.currencyCode, reason: version.reason, source: version.source, createdAt: version.createdAt.toISOString() })),
      })),
      media: record.media.map((media) => ({ id: media.id, url: `/api/v1/admin/catalog/media/${media.id}`, altText: media.altText, mimeType: media.mimeType, sizeBytes: media.sizeBytes, width: media.width, height: media.height, isPrimary: media.isPrimary, sortOrder: media.sortOrder })),
      privateDataIncluded: false,
    };
  }
}
