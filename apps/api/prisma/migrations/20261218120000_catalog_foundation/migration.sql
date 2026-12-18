-- Mission 4 synthetic catalog foundation. No stock, supplier, order, customer,
-- cart, payment, or fulfillment tables are created in this migration.

CREATE TYPE "CatalogPublicationStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'PUBLISHED', 'ARCHIVED');
CREATE TYPE "SpecificationValueType" AS ENUM ('TEXT', 'INTEGER', 'DECIMAL', 'BOOLEAN', 'ENUM');
CREATE TYPE "VerificationStatus" AS ENUM ('UNVERIFIED', 'VERIFIED');
CREATE TYPE "AdminRole" AS ENUM ('CATALOG_VIEWER', 'CATALOG_EDITOR', 'CATALOG_PRICE_MANAGER', 'CATALOG_PUBLISHER', 'STORE_ADMIN');

CREATE TABLE "AdminUser" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "email" VARCHAR(254) NOT NULL,
  "passwordHash" VARCHAR(100) NOT NULL,
  "role" "AdminRole" NOT NULL DEFAULT 'CATALOG_VIEWER',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "isDemo" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AdminUser_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AdminUser_email_key" ON "AdminUser"("email");
CREATE INDEX "AdminUser_role_isActive_idx" ON "AdminUser"("role", "isActive");

CREATE TABLE "AdminSession" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL,
  "tokenHash" VARCHAR(64) NOT NULL,
  "csrfTokenHash" VARCHAR(64) NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "revokedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AdminSession_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AdminSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "AdminUser"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "AdminSession_tokenHash_key" ON "AdminSession"("tokenHash");
CREATE INDEX "AdminSession_userId_expiresAt_idx" ON "AdminSession"("userId", "expiresAt");
CREATE INDEX "AdminSession_expiresAt_revokedAt_idx" ON "AdminSession"("expiresAt", "revokedAt");

CREATE TABLE "Brand" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "name" VARCHAR(120) NOT NULL,
  "slug" VARCHAR(180) NOT NULL,
  "description" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "normalizedName" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Brand_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Brand_slug_key" ON "Brand"("slug");
CREATE INDEX "Brand_isActive_name_idx" ON "Brand"("isActive", "name");

CREATE TABLE "Category" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "name" VARCHAR(120) NOT NULL,
  "slug" VARCHAR(180) NOT NULL,
  "description" TEXT,
  "parentId" UUID,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "normalizedName" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Category_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Category_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Category_slug_key" ON "Category"("slug");
CREATE INDEX "Category_parentId_isActive_sortOrder_idx" ON "Category"("parentId", "isActive", "sortOrder");

CREATE TABLE "SpecificationDefinition" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "key" VARCHAR(80) NOT NULL,
  "label" VARCHAR(120) NOT NULL,
  "groupKey" VARCHAR(80) NOT NULL,
  "valueType" "SpecificationValueType" NOT NULL,
  "unitCode" VARCHAR(32),
  "isSearchable" BOOLEAN NOT NULL DEFAULT true,
  "isFilterable" BOOLEAN NOT NULL DEFAULT false,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "enumOptions" JSONB,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SpecificationDefinition_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SpecificationDefinition_key_key" ON "SpecificationDefinition"("key");
CREATE INDEX "SpecificationDefinition_isActive_isFilterable_sortOrder_idx" ON "SpecificationDefinition"("isActive", "isFilterable", "sortOrder");
CREATE INDEX "SpecificationDefinition_groupKey_sortOrder_idx" ON "SpecificationDefinition"("groupKey", "sortOrder");

CREATE TABLE "CategorySpecification" (
  "categoryId" UUID NOT NULL,
  "definitionId" UUID NOT NULL,
  "isRequired" BOOLEAN NOT NULL DEFAULT false,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "CategorySpecification_pkey" PRIMARY KEY ("categoryId", "definitionId"),
  CONSTRAINT "CategorySpecification_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "CategorySpecification_definitionId_fkey" FOREIGN KEY ("definitionId") REFERENCES "SpecificationDefinition"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "CategorySpecification_definitionId_categoryId_idx" ON "CategorySpecification"("definitionId", "categoryId");

CREATE TABLE "Product" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "brandId" UUID NOT NULL,
  "categoryId" UUID NOT NULL,
  "title" VARCHAR(180) NOT NULL,
  "slug" VARCHAR(220) NOT NULL,
  "modelName" VARCHAR(180) NOT NULL,
  "shortDescription" VARCHAR(360) NOT NULL,
  "description" TEXT NOT NULL,
  "seoTitle" VARCHAR(180),
  "seoDescription" VARCHAR(320),
  "normalizedSearch" TEXT NOT NULL,
  "lowestPriceRial" BIGINT,
  "publicationStatus" "CatalogPublicationStatus" NOT NULL DEFAULT 'DRAFT',
  "publishedAt" TIMESTAMP(3),
  "createdById" UUID,
  "publishedById" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Product_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Product_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Product_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "Product_publishedById_fkey" FOREIGN KEY ("publishedById") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Product_slug_key" ON "Product"("slug");
CREATE INDEX "Product_publicationStatus_updatedAt_idx" ON "Product"("publicationStatus", "updatedAt");
CREATE INDEX "Product_brandId_publicationStatus_idx" ON "Product"("brandId", "publicationStatus");
CREATE INDEX "Product_categoryId_publicationStatus_idx" ON "Product"("categoryId", "publicationStatus");
CREATE INDEX "Product_publicationStatus_lowestPriceRial_idx" ON "Product"("publicationStatus", "lowestPriceRial");

CREATE TABLE "ProductVariant" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "productId" UUID NOT NULL,
  "sku" VARCHAR(100) NOT NULL,
  "partNumber" VARCHAR(120),
  "label" VARCHAR(140) NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "isDefault" BOOLEAN NOT NULL DEFAULT false,
  "priceRial" BIGINT,
  "priceCurrencyCode" VARCHAR(3) NOT NULL DEFAULT 'IRR',
  "priceValidUntil" TIMESTAMP(3),
  "priceUpdatedAt" TIMESTAMP(3),
  "normalizedSearch" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ProductVariant_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ProductVariant_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "ProductVariant_sku_key" ON "ProductVariant"("sku");
CREATE UNIQUE INDEX "ProductVariant_productId_partNumber_key" ON "ProductVariant"("productId", "partNumber");
CREATE INDEX "ProductVariant_productId_isActive_isDefault_idx" ON "ProductVariant"("productId", "isActive", "isDefault");
CREATE INDEX "ProductVariant_isActive_priceRial_idx" ON "ProductVariant"("isActive", "priceRial");
CREATE INDEX "ProductVariant_priceCurrencyCode_priceRial_idx" ON "ProductVariant"("priceCurrencyCode", "priceRial");

CREATE TABLE "ProductSpecification" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "variantId" UUID NOT NULL,
  "definitionId" UUID NOT NULL,
  "valueText" VARCHAR(500),
  "valueInteger" BIGINT,
  "valueDecimal" DECIMAL(24,8),
  "valueBoolean" BOOLEAN,
  "unitCode" VARCHAR(32),
  "source" VARCHAR(240),
  "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ProductSpecification_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ProductSpecification_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ProductSpecification_definitionId_fkey" FOREIGN KEY ("definitionId") REFERENCES "SpecificationDefinition"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "ProductSpecification_variantId_definitionId_key" ON "ProductSpecification"("variantId", "definitionId");
CREATE INDEX "ProductSpecification_definitionId_valueText_idx" ON "ProductSpecification"("definitionId", "valueText");
CREATE INDEX "ProductSpecification_definitionId_valueInteger_idx" ON "ProductSpecification"("definitionId", "valueInteger");
CREATE INDEX "ProductSpecification_definitionId_valueDecimal_idx" ON "ProductSpecification"("definitionId", "valueDecimal");

CREATE TABLE "PriceVersion" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "variantId" UUID NOT NULL,
  "version" INTEGER NOT NULL,
  "amountRial" BIGINT NOT NULL,
  "currencyCode" VARCHAR(3) NOT NULL DEFAULT 'IRR',
  "validUntil" TIMESTAMP(3),
  "reason" VARCHAR(240) NOT NULL,
  "source" VARCHAR(80) NOT NULL DEFAULT 'admin-entry',
  "actorId" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PriceVersion_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PriceVersion_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "PriceVersion_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "PriceVersion_variantId_version_key" ON "PriceVersion"("variantId", "version");
CREATE INDEX "PriceVersion_variantId_createdAt_idx" ON "PriceVersion"("variantId", "createdAt" DESC);

CREATE TABLE "MediaAsset" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "productId" UUID NOT NULL,
  "variantId" UUID,
  "storageKey" VARCHAR(180),
  "localAssetPath" VARCHAR(240),
  "mimeType" VARCHAR(80) NOT NULL,
  "sizeBytes" INTEGER NOT NULL,
  "width" INTEGER NOT NULL,
  "height" INTEGER NOT NULL,
  "altText" VARCHAR(240) NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isPrimary" BOOLEAN NOT NULL DEFAULT false,
  "uploadedById" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "MediaAsset_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "MediaAsset_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "MediaAsset_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "MediaAsset_storageKey_key" ON "MediaAsset"("storageKey");
CREATE INDEX "MediaAsset_productId_isPrimary_sortOrder_idx" ON "MediaAsset"("productId", "isPrimary", "sortOrder");
CREATE INDEX "MediaAsset_variantId_sortOrder_idx" ON "MediaAsset"("variantId", "sortOrder");

CREATE TABLE "AuditEvent" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "actorId" UUID,
  "action" VARCHAR(80) NOT NULL,
  "targetType" VARCHAR(80) NOT NULL,
  "targetId" VARCHAR(120) NOT NULL,
  "reason" VARCHAR(240),
  "beforeData" JSONB,
  "afterData" JSONB,
  "correlationId" VARCHAR(80),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AuditEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "AuditEvent_targetType_targetId_createdAt_idx" ON "AuditEvent"("targetType", "targetId", "createdAt" DESC);
CREATE INDEX "AuditEvent_actorId_createdAt_idx" ON "AuditEvent"("actorId", "createdAt" DESC);
CREATE INDEX "AuditEvent_createdAt_idx" ON "AuditEvent"("createdAt" DESC);
