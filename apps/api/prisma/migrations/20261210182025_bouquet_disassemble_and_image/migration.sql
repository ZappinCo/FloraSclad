-- AlterTable
ALTER TABLE "bouquets" ADD COLUMN     "disassembled_at" TIMESTAMPTZ,
ADD COLUMN     "image_url" TEXT;

-- CreateTable
CREATE TABLE "bouquet_item_allocations" (
    "id" SERIAL NOT NULL,
    "bouquet_item_id" INTEGER NOT NULL,
    "supply_id" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,

    CONSTRAINT "bouquet_item_allocations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "bouquet_item_allocations_bouquet_item_id_idx" ON "bouquet_item_allocations"("bouquet_item_id");

-- CreateIndex
CREATE INDEX "bouquet_item_allocations_supply_id_idx" ON "bouquet_item_allocations"("supply_id");

-- AddForeignKey
ALTER TABLE "bouquet_item_allocations" ADD CONSTRAINT "bouquet_item_allocations_bouquet_item_id_fkey" FOREIGN KEY ("bouquet_item_id") REFERENCES "bouquet_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bouquet_item_allocations" ADD CONSTRAINT "bouquet_item_allocations_supply_id_fkey" FOREIGN KEY ("supply_id") REFERENCES "product_supplies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
