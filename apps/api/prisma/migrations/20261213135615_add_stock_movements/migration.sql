-- CreateTable
CREATE TABLE "stock_movements" (
    "id" SERIAL NOT NULL,
    "product_id" INTEGER NOT NULL,
    "supply_id" INTEGER,
    "type" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "price_buy" DECIMAL(10,2),
    "price_sell" DECIMAL(10,2),
    "reason" TEXT,
    "user_id" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_movements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "stock_movements_product_id_idx" ON "stock_movements"("product_id");

-- CreateIndex
CREATE INDEX "stock_movements_created_at_idx" ON "stock_movements"("created_at");

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_supply_id_fkey" FOREIGN KEY ("supply_id") REFERENCES "product_supplies"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Бэкфилл: для всех существующих партий создаём receipt-движения
INSERT INTO stock_movements (product_id, supply_id, type, quantity, price_buy, price_sell, created_at)
SELECT
  ps.product_id,
  ps.id,
  'receipt',
  ps.quantity,
  ps.price_buy,
  ps.price_sell,
  ps.received_at
FROM product_supplies ps;
