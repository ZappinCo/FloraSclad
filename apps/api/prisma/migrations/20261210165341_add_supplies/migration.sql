-- AlterTable
ALTER TABLE "product_supplies" ADD COLUMN     "delivery_cost_per_unit" DECIMAL(10,2),
ADD COLUMN     "supply_id" INTEGER;

-- CreateTable
CREATE TABLE "supplies" (
    "id" SERIAL NOT NULL,
    "delivery_cost" DECIMAL(10,2) NOT NULL,
    "received_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "note" TEXT,
    "supplier" TEXT,
    "created_by_id" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "supplies_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "product_supplies" ADD CONSTRAINT "product_supplies_supply_id_fkey" FOREIGN KEY ("supply_id") REFERENCES "supplies"("id") ON DELETE SET NULL ON UPDATE CASCADE;
