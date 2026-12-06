/*
  Warnings:

  - You are about to drop the column `default_coefficient` on the `products` table. All the data in the column will be lost.
  - You are about to drop the column `default_price_buy` on the `products` table. All the data in the column will be lost.
  - You are about to drop the column `default_price_sell` on the `products` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "products" DROP COLUMN "default_coefficient",
DROP COLUMN "default_price_buy",
DROP COLUMN "default_price_sell";
