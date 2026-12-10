export interface SupplyDocumentItem {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  quantityCurrent: number;
  /** Базовая цена без доставки */
  basePriceBuy: number;
  /** Доля доставки на единицу */
  deliveryCostPerUnit: number;
  /** Итоговая себестоимость единицы (base + delivery) */
  priceBuy: number;
  priceSell: number;
  coefficient: number | null;
  expiryDate: string | null;
}

export interface SupplyDocument {
  id: number;
  deliveryCost: number;
  receivedAt: string;
  note: string | null;
  supplier: string | null;
  /** Сумма basePriceBuy × quantity по всем позициям */
  totalItemsCost: number;
  /** totalItemsCost + deliveryCost */
  totalCost: number;
  items: SupplyDocumentItem[];
  createdAt: string;
}