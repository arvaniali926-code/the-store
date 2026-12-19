ALTER TABLE "CustomerOrder"
  ADD COLUMN "reservationCreatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "reservationExpiresAt" TIMESTAMP(3),
  ADD COLUMN "reservationReleasedAt" TIMESTAMP(3);

UPDATE "CustomerOrder"
SET "reservationCreatedAt" = "createdAt",
    "reservationExpiresAt" = "createdAt" + INTERVAL '20 minutes';
ALTER TABLE "CustomerOrder" ALTER COLUMN "reservationExpiresAt" SET NOT NULL;
ALTER TABLE "CustomerOrder" ADD CONSTRAINT "CustomerOrder_reservation_window_check"
  CHECK ("reservationExpiresAt" > "reservationCreatedAt");
ALTER TABLE "CustomerOrder" ADD CONSTRAINT "CustomerOrder_reservation_release_check"
  CHECK ("reservationReleasedAt" IS NULL OR "reservationReleasedAt" >= "reservationCreatedAt");
CREATE INDEX "CustomerOrder_expirable_reservations_idx"
  ON "CustomerOrder"("reservationExpiresAt", "createdAt")
  WHERE "status" = 'PENDING' AND "reservationReleasedAt" IS NULL;

ALTER TABLE "CustomerOrderItem" ALTER COLUMN "variantId" SET NOT NULL;
ALTER TABLE "CustomerOrderItem" DROP CONSTRAINT "CustomerOrderItem_variantId_fkey";
ALTER TABLE "CustomerOrderItem" ADD CONSTRAINT "CustomerOrderItem_variantId_fkey"
  FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "CustomerOrderEvent" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "orderId" UUID NOT NULL,
  "actorCustomerId" UUID,
  "eventType" VARCHAR(40) NOT NULL,
  "fromStatus" VARCHAR(32),
  "toStatus" VARCHAR(32) NOT NULL,
  "reason" VARCHAR(240) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CustomerOrderEvent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CustomerOrderEvent_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "CustomerOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "CustomerOrderEvent_actorCustomerId_fkey" FOREIGN KEY ("actorCustomerId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "CustomerOrderEvent" ("orderId", "eventType", "fromStatus", "toStatus", "reason", "createdAt")
SELECT "id", 'RESERVATION_MIGRATED', NULL, "status"::text,
       'Existing Mission 7 order reservation migrated; expiry scheduled from original creation time', "createdAt"
FROM "CustomerOrder";
CREATE INDEX "CustomerOrderEvent_orderId_createdAt_idx" ON "CustomerOrderEvent"("orderId", "createdAt");
CREATE INDEX "CustomerOrderEvent_eventType_createdAt_idx" ON "CustomerOrderEvent"("eventType", "createdAt");
