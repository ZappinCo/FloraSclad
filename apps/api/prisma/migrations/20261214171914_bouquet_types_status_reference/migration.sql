-- AlterTable
ALTER TABLE "bouquets" ADD COLUMN     "customer_note" TEXT,
ADD COLUMN     "reference_url" TEXT,
ADD COLUMN     "requested_price" DECIMAL(10,2),
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'agreed',
ADD COLUMN     "type" TEXT NOT NULL DEFAULT 'shop_window',
ADD COLUMN     "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "work_cost" SET DEFAULT 0;

-- CreateIndex
CREATE INDEX "bouquets_type_idx" ON "bouquets"("type");

-- CreateIndex
CREATE INDEX "bouquets_status_idx" ON "bouquets"("status");
