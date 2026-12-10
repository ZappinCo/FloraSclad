-- CreateTable
CREATE TABLE "bouquets" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "work_cost" DECIMAL(10,2) NOT NULL,
    "created_by_id" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bouquets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bouquet_items" (
    "id" SERIAL NOT NULL,
    "bouquet_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "product_name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "price_per_unit" DECIMAL(10,2) NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bouquet_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "bouquet_items_bouquet_id_idx" ON "bouquet_items"("bouquet_id");

-- CreateIndex
CREATE INDEX "bouquet_items_product_id_idx" ON "bouquet_items"("product_id");

-- AddForeignKey
ALTER TABLE "bouquet_items" ADD CONSTRAINT "bouquet_items_bouquet_id_fkey" FOREIGN KEY ("bouquet_id") REFERENCES "bouquets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bouquet_items" ADD CONSTRAINT "bouquet_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
