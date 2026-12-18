ALTER TYPE "AdminRole" ADD VALUE 'SUPPLIER_MANAGER';
ALTER TYPE "AdminRole" ADD VALUE 'INVENTORY_VIEWER';
ALTER TYPE "AdminRole" ADD VALUE 'INVENTORY_MANAGER';

CREATE TYPE "SupplierStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'ARCHIVED');
CREATE TYPE "SnapshotVerificationStatus" AS ENUM ('UNVERIFIED', 'VERIFIED', 'REJECTED');
CREATE TYPE "InventoryDiscrepancyStatus" AS ENUM ('OPEN', 'REVIEWED', 'RESOLVED');

CREATE TABLE "SupplierCategory" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "key" VARCHAR(80) NOT NULL,
  "name" VARCHAR(120) NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SupplierCategory_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SupplierCategory_key_key" ON "SupplierCategory"("key");
CREATE INDEX "SupplierCategory_isActive_name_idx" ON "SupplierCategory"("isActive", "name");

CREATE TABLE "Supplier" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "categoryId" UUID,
  "name" VARCHAR(160) NOT NULL,
  "legalName" VARCHAR(200),
  "contactName" VARCHAR(120),
  "email" VARCHAR(254),
  "phone" VARCHAR(40),
  "address" VARCHAR(500),
  "paymentTerms" VARCHAR(240),
  "privateNotes" TEXT,
  "status" "SupplierStatus" NOT NULL DEFAULT 'INACTIVE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Supplier_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "SupplierCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "Supplier_status_name_idx" ON "Supplier"("status", "name");
CREATE INDEX "Supplier_categoryId_status_idx" ON "Supplier"("categoryId", "status");

CREATE TABLE "SupplierOffer" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "supplierId" UUID NOT NULL,
  "variantId" UUID NOT NULL,
  "supplierSku" VARCHAR(120),
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "customerOrderable" BOOLEAN NOT NULL DEFAULT false,
  "leadTimeDays" INTEGER,
  "purchaseAmount" DECIMAL(24,8),
  "purchaseCurrencyCode" VARCHAR(3),
  "purchaseUpdatedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SupplierOffer_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SupplierOffer_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "SupplierOffer_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "SupplierOffer_purchaseAmount_check" CHECK ("purchaseAmount" IS NULL OR "purchaseAmount" >= 0),
  CONSTRAINT "SupplierOffer_currency_pair_check" CHECK (("purchaseAmount" IS NULL AND "purchaseCurrencyCode" IS NULL) OR ("purchaseAmount" IS NOT NULL AND "purchaseCurrencyCode" ~ '^[A-Z]{3}$')),
  CONSTRAINT "SupplierOffer_leadTimeDays_check" CHECK ("leadTimeDays" IS NULL OR "leadTimeDays" >= 0)
);
CREATE UNIQUE INDEX "SupplierOffer_supplierId_variantId_key" ON "SupplierOffer"("supplierId", "variantId");
CREATE INDEX "SupplierOffer_variantId_isActive_idx" ON "SupplierOffer"("variantId", "isActive");
CREATE INDEX "SupplierOffer_supplierId_isActive_idx" ON "SupplierOffer"("supplierId", "isActive");

CREATE TABLE "SupplierCostHistory" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "offerId" UUID NOT NULL,
  "previousAmount" DECIMAL(24,8),
  "previousCurrencyCode" VARCHAR(3),
  "newAmount" DECIMAL(24,8) NOT NULL,
  "newCurrencyCode" VARCHAR(3) NOT NULL,
  "source" VARCHAR(80) NOT NULL,
  "actorId" UUID,
  "reason" VARCHAR(240) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SupplierCostHistory_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SupplierCostHistory_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "SupplierOffer"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "SupplierCostHistory_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "SupplierCostHistory_amount_check" CHECK ("newAmount" >= 0 AND ("previousAmount" IS NULL OR "previousAmount" >= 0)),
  CONSTRAINT "SupplierCostHistory_currency_check" CHECK ("newCurrencyCode" ~ '^[A-Z]{3}$' AND ("previousCurrencyCode" IS NULL OR "previousCurrencyCode" ~ '^[A-Z]{3}$'))
);
CREATE INDEX "SupplierCostHistory_offerId_createdAt_idx" ON "SupplierCostHistory"("offerId", "createdAt" DESC);

CREATE TABLE "SupplierStockSnapshot" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "offerId" UUID NOT NULL,
  "quantity" INTEGER,
  "source" VARCHAR(120) NOT NULL,
  "reportedAt" TIMESTAMP(3),
  "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "verificationStatus" "SnapshotVerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
  "verifiedAt" TIMESTAMP(3),
  "reviewerId" UUID,
  "notes" VARCHAR(500),
  CONSTRAINT "SupplierStockSnapshot_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SupplierStockSnapshot_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "SupplierOffer"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "SupplierStockSnapshot_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "SupplierStockSnapshot_quantity_check" CHECK ("quantity" IS NULL OR "quantity" >= 0),
  CONSTRAINT "SupplierStockSnapshot_verified_check" CHECK (("verificationStatus" = 'VERIFIED' AND "verifiedAt" IS NOT NULL AND "reviewerId" IS NOT NULL) OR ("verificationStatus" <> 'VERIFIED'))
);
CREATE INDEX "SupplierStockSnapshot_offerId_receivedAt_idx" ON "SupplierStockSnapshot"("offerId", "receivedAt" DESC);
CREATE INDEX "SupplierStockSnapshot_verificationStatus_receivedAt_idx" ON "SupplierStockSnapshot"("verificationStatus", "receivedAt");

CREATE TABLE "InventoryPolicy" (
  "id" VARCHAR(32) NOT NULL DEFAULT 'global',
  "supplierSnapshotTtlMinutes" INTEGER,
  "supplierStockOrderable" BOOLEAN NOT NULL DEFAULT false,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedById" UUID,
  CONSTRAINT "InventoryPolicy_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "InventoryPolicy_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "InventoryPolicy_singleton_check" CHECK ("id" = 'global'),
  CONSTRAINT "InventoryPolicy_ttl_check" CHECK ("supplierSnapshotTtlMinutes" IS NULL OR "supplierSnapshotTtlMinutes" BETWEEN 1 AND 10080)
);

CREATE TABLE "InventoryBalance" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "variantId" UUID NOT NULL,
  "onHand" INTEGER NOT NULL DEFAULT 0,
  "reserved" INTEGER NOT NULL DEFAULT 0,
  "quarantined" INTEGER NOT NULL DEFAULT 0,
  "damaged" INTEGER NOT NULL DEFAULT 0,
  "safetyStock" INTEGER NOT NULL DEFAULT 0,
  "version" INTEGER NOT NULL DEFAULT 0,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "InventoryBalance_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "InventoryBalance_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "InventoryBalance_nonnegative_check" CHECK ("onHand" >= 0 AND "reserved" >= 0 AND "quarantined" >= 0 AND "damaged" >= 0 AND "safetyStock" >= 0 AND "version" >= 0),
  CONSTRAINT "InventoryBalance_physical_subset_check" CHECK ("reserved" + "quarantined" + "damaged" <= "onHand")
);
CREATE UNIQUE INDEX "InventoryBalance_variantId_key" ON "InventoryBalance"("variantId");
CREATE INDEX "InventoryBalance_onHand_reserved_idx" ON "InventoryBalance"("onHand", "reserved");

CREATE TABLE "InventoryLedger" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "variantId" UUID NOT NULL,
  "eventType" VARCHAR(32) NOT NULL,
  "onHandBefore" INTEGER NOT NULL,
  "onHandAfter" INTEGER NOT NULL,
  "reservedBefore" INTEGER NOT NULL,
  "reservedAfter" INTEGER NOT NULL,
  "quarantinedBefore" INTEGER NOT NULL,
  "quarantinedAfter" INTEGER NOT NULL,
  "damagedBefore" INTEGER NOT NULL,
  "damagedAfter" INTEGER NOT NULL,
  "safetyStockBefore" INTEGER NOT NULL,
  "safetyStockAfter" INTEGER NOT NULL,
  "reason" VARCHAR(240) NOT NULL,
  "reference" VARCHAR(160) NOT NULL,
  "supplierOfferId" UUID,
  "actorId" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "InventoryLedger_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "InventoryLedger_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "InventoryLedger_supplierOfferId_fkey" FOREIGN KEY ("supplierOfferId") REFERENCES "SupplierOffer"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "InventoryLedger_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "InventoryLedger_nonnegative_check" CHECK ("onHandBefore" >= 0 AND "onHandAfter" >= 0 AND "reservedBefore" >= 0 AND "reservedAfter" >= 0 AND "quarantinedBefore" >= 0 AND "quarantinedAfter" >= 0 AND "damagedBefore" >= 0 AND "damagedAfter" >= 0 AND "safetyStockBefore" >= 0 AND "safetyStockAfter" >= 0),
  CONSTRAINT "InventoryLedger_before_subset_check" CHECK ("reservedBefore" + "quarantinedBefore" + "damagedBefore" <= "onHandBefore"),
  CONSTRAINT "InventoryLedger_after_subset_check" CHECK ("reservedAfter" + "quarantinedAfter" + "damagedAfter" <= "onHandAfter")
);
CREATE FUNCTION "rejectInventoryLedgerMutation"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'InventoryLedger is append-only' USING ERRCODE = '55000';
END;
$$;
CREATE TRIGGER "InventoryLedger_no_update_delete"
  BEFORE UPDATE OR DELETE ON "InventoryLedger"
  FOR EACH ROW EXECUTE FUNCTION "rejectInventoryLedgerMutation"();
CREATE TRIGGER "InventoryLedger_no_truncate"
  BEFORE TRUNCATE ON "InventoryLedger"
  FOR EACH STATEMENT EXECUTE FUNCTION "rejectInventoryLedgerMutation"();

CREATE INDEX "InventoryLedger_variantId_createdAt_idx" ON "InventoryLedger"("variantId", "createdAt" DESC);
CREATE INDEX "InventoryLedger_eventType_createdAt_idx" ON "InventoryLedger"("eventType", "createdAt" DESC);

CREATE TABLE "InventoryDiscrepancy" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "variantId" UUID NOT NULL,
  "expectedCount" INTEGER,
  "observedCount" INTEGER NOT NULL,
  "source" VARCHAR(120) NOT NULL,
  "status" "InventoryDiscrepancyStatus" NOT NULL DEFAULT 'OPEN',
  "notes" VARCHAR(500),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolvedAt" TIMESTAMP(3),
  "actorId" UUID,
  "resolverId" UUID,
  CONSTRAINT "InventoryDiscrepancy_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "InventoryDiscrepancy_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "InventoryDiscrepancy_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "InventoryDiscrepancy_resolverId_fkey" FOREIGN KEY ("resolverId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "InventoryDiscrepancy_count_check" CHECK (("expectedCount" IS NULL OR "expectedCount" >= 0) AND "observedCount" >= 0),
  CONSTRAINT "InventoryDiscrepancy_resolution_check" CHECK (("status" = 'RESOLVED' AND "resolvedAt" IS NOT NULL) OR ("status" <> 'RESOLVED'))
);
CREATE INDEX "InventoryDiscrepancy_status_createdAt_idx" ON "InventoryDiscrepancy"("status", "createdAt" DESC);
CREATE INDEX "InventoryDiscrepancy_variantId_createdAt_idx" ON "InventoryDiscrepancy"("variantId", "createdAt" DESC);

CREATE TABLE "InventoryAlertRule" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "key" VARCHAR(80) NOT NULL,
  "threshold" INTEGER NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT false,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedById" UUID,
  CONSTRAINT "InventoryAlertRule_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "InventoryAlertRule_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "InventoryAlertRule_threshold_check" CHECK ("threshold" >= 0)
);
CREATE UNIQUE INDEX "InventoryAlertRule_key_key" ON "InventoryAlertRule"("key");
CREATE INDEX "InventoryAlertRule_isActive_key_idx" ON "InventoryAlertRule"("isActive", "key");
