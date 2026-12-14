-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "daily_number" INTEGER;

-- Бэкфилл: для каждого заказа — порядковый номер в свой день создания
UPDATE "orders" o
SET "daily_number" = sub.n
FROM (
  SELECT id,
         ROW_NUMBER() OVER (
           PARTITION BY date(created_at)
           ORDER BY created_at, id
         ) AS n
  FROM "orders"
) sub
WHERE o.id = sub.id;
