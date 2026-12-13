-- AlterTable
ALTER TABLE "products" ADD COLUMN     "inventory_group_id" INTEGER;

-- CreateTable
CREATE TABLE "inventory_groups" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "color_id" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "inventory_groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventories" (
    "id" SERIAL NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'in_progress',
    "started_by_id" INTEGER,
    "started_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ,
    "note" TEXT,

    CONSTRAINT "inventories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_items" (
    "id" SERIAL NOT NULL,
    "inventory_id" INTEGER NOT NULL,
    "group_id" INTEGER,
    "group_name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "color_id" INTEGER,
    "color_name" TEXT,
    "accounting_quantity" INTEGER NOT NULL,
    "actual_quantity" INTEGER,
    "discrepancy" INTEGER,
    "applied_difference" INTEGER,
    "surplus_product_id" INTEGER,
    "surplus_price_buy" DECIMAL(10,2),
    "added_manually" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,

    CONSTRAINT "inventory_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "inventory_groups_name_key" ON "inventory_groups"("name");

-- CreateIndex
CREATE INDEX "inventory_groups_type_idx" ON "inventory_groups"("type");

-- CreateIndex
CREATE INDEX "inventories_status_idx" ON "inventories"("status");

-- CreateIndex
CREATE INDEX "inventories_started_at_idx" ON "inventories"("started_at");

-- CreateIndex
CREATE INDEX "inventory_items_inventory_id_idx" ON "inventory_items"("inventory_id");

-- CreateIndex
CREATE INDEX "products_inventory_group_id_idx" ON "products"("inventory_group_id");

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_inventory_group_id_fkey" FOREIGN KEY ("inventory_group_id") REFERENCES "inventory_groups"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_groups" ADD CONSTRAINT "inventory_groups_color_id_fkey" FOREIGN KEY ("color_id") REFERENCES "colors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_items" ADD CONSTRAINT "inventory_items_inventory_id_fkey" FOREIGN KEY ("inventory_id") REFERENCES "inventories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_items" ADD CONSTRAINT "inventory_items_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "inventory_groups"("id") ON DELETE SET NULL ON UPDATE CASCADE;
