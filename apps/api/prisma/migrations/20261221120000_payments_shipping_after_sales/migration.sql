ALTER TYPE "CustomerOrderStatus" ADD VALUE 'CONFIRMED';
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING','PROCESSING','SUCCEEDED','FAILED','CANCELLED','REFUNDED','PARTIALLY_REFUNDED');
CREATE TYPE "PaymentEventType" AS ENUM ('CREATED','PROCESSING','SUCCEEDED','FAILED','CANCELLED','REFUNDED','PARTIALLY_REFUNDED');
CREATE TYPE "ShippingStatus" AS ENUM ('NOT_SHIPPED','PREPARING','READY_FOR_PICKUP','SHIPPED','IN_TRANSIT','DELIVERED','DELIVERY_FAILED','RETURNED','CANCELLED');
CREATE TYPE "AfterSalesType" AS ENUM ('SUPPORT','RETURN','EXCHANGE','WARRANTY_REVIEW');
CREATE TYPE "AfterSalesStatus" AS ENUM ('OPEN','UNDER_REVIEW','APPROVED','REJECTED','WAITING_FOR_CUSTOMER','IN_PROGRESS','RESOLVED','CLOSED');

CREATE TABLE "Payment" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "orderId" UUID NOT NULL, "customerId" UUID NOT NULL,
  "provider" VARCHAR(40) NOT NULL DEFAULT 'LOCAL_SIMULATOR', "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
  "amountMinor" BIGINT NOT NULL, "currencyCode" VARCHAR(3) NOT NULL, "idempotencyKey" VARCHAR(100) NOT NULL,
  "providerReference" VARCHAR(120), "failureCode" VARCHAR(60), "refundedMinor" BIGINT NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "confirmedAt" TIMESTAMP(3), "failedAt" TIMESTAMP(3), "refundedAt" TIMESTAMP(3),
  CONSTRAINT "Payment_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Payment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "CustomerOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Payment_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Payment_amount_positive" CHECK ("amountMinor" > 0),
  CONSTRAINT "Payment_refund_range" CHECK ("refundedMinor" >= 0 AND "refundedMinor" <= "amountMinor")
);
CREATE UNIQUE INDEX "Payment_customerId_idempotencyKey_key" ON "Payment"("customerId","idempotencyKey");
CREATE UNIQUE INDEX "Payment_provider_providerReference_key" ON "Payment"("provider","providerReference");
CREATE INDEX "Payment_orderId_createdAt_idx" ON "Payment"("orderId","createdAt");
CREATE INDEX "Payment_status_createdAt_idx" ON "Payment"("status","createdAt");

CREATE TABLE "PaymentEvent" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "paymentId" UUID NOT NULL, "eventType" "PaymentEventType" NOT NULL,
  "fromStatus" "PaymentStatus", "toStatus" "PaymentStatus" NOT NULL, "amountMinor" BIGINT, "errorCode" VARCHAR(60),
  "idempotencyKey" VARCHAR(100), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PaymentEvent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PaymentEvent_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "PaymentEvent_paymentId_idempotencyKey_key" ON "PaymentEvent"("paymentId","idempotencyKey");
CREATE INDEX "PaymentEvent_paymentId_createdAt_idx" ON "PaymentEvent"("paymentId","createdAt");

CREATE TABLE "ShippingMethod" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "code" VARCHAR(40) NOT NULL, "name" VARCHAR(100) NOT NULL,
  "carrierLabel" VARCHAR(100) NOT NULL, "feeMinor" BIGINT NOT NULL, "currencyCode" VARCHAR(3) NOT NULL DEFAULT 'IRR',
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ShippingMethod_pkey" PRIMARY KEY ("id"), CONSTRAINT "ShippingMethod_fee_nonnegative" CHECK ("feeMinor" >= 0)
);
CREATE UNIQUE INDEX "ShippingMethod_code_key" ON "ShippingMethod"("code");

CREATE TABLE "Shipment" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "orderId" UUID NOT NULL, "shippingMethodId" UUID NOT NULL,
  "status" "ShippingStatus" NOT NULL DEFAULT 'NOT_SHIPPED', "recipientSnapshot" JSONB NOT NULL, "carrierLabel" VARCHAR(100) NOT NULL,
  "feeMinor" BIGINT NOT NULL, "currencyCode" VARCHAR(3) NOT NULL DEFAULT 'IRR', "trackingCode" VARCHAR(120), "idempotencyKey" VARCHAR(100) NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, "shippedAt" TIMESTAMP(3), "deliveredAt" TIMESTAMP(3),
  CONSTRAINT "Shipment_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Shipment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "CustomerOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Shipment_shippingMethodId_fkey" FOREIGN KEY ("shippingMethodId") REFERENCES "ShippingMethod"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Shipment_fee_nonnegative" CHECK ("feeMinor" >= 0)
);
CREATE UNIQUE INDEX "Shipment_orderId_idempotencyKey_key" ON "Shipment"("orderId","idempotencyKey");
CREATE INDEX "Shipment_orderId_createdAt_idx" ON "Shipment"("orderId","createdAt");
CREATE INDEX "Shipment_status_updatedAt_idx" ON "Shipment"("status","updatedAt");

CREATE TABLE "ShipmentEvent" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "shipmentId" UUID NOT NULL, "fromStatus" "ShippingStatus", "toStatus" "ShippingStatus" NOT NULL,
  "note" VARCHAR(500), "actorAdminId" UUID, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ShipmentEvent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ShipmentEvent_shipmentId_fkey" FOREIGN KEY ("shipmentId") REFERENCES "Shipment"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "ShipmentEvent_shipmentId_createdAt_idx" ON "ShipmentEvent"("shipmentId","createdAt");

CREATE TABLE "AfterSalesCase" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "orderId" UUID NOT NULL, "customerId" UUID NOT NULL,
  "type" "AfterSalesType" NOT NULL, "status" "AfterSalesStatus" NOT NULL DEFAULT 'OPEN', "reason" VARCHAR(120) NOT NULL,
  "description" VARCHAR(4000) NOT NULL, "evidenceUrls" JSONB, "idempotencyKey" VARCHAR(100) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AfterSalesCase_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AfterSalesCase_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "CustomerOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "AfterSalesCase_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "AfterSalesCase_customerId_idempotencyKey_key" ON "AfterSalesCase"("customerId","idempotencyKey");
CREATE INDEX "AfterSalesCase_customerId_createdAt_idx" ON "AfterSalesCase"("customerId","createdAt");
CREATE INDEX "AfterSalesCase_status_createdAt_idx" ON "AfterSalesCase"("status","createdAt");

CREATE TABLE "AfterSalesActivity" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(), "caseId" UUID NOT NULL, "fromStatus" "AfterSalesStatus", "toStatus" "AfterSalesStatus",
  "message" VARCHAR(4000) NOT NULL, "internal" BOOLEAN NOT NULL DEFAULT FALSE, "actorType" VARCHAR(20) NOT NULL,
  "actorId" UUID, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AfterSalesActivity_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AfterSalesActivity_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "AfterSalesCase"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "AfterSalesActivity_caseId_createdAt_idx" ON "AfterSalesActivity"("caseId","createdAt");
