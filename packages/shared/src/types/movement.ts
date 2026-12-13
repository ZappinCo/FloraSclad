export type StockMovementType =
  | 'receipt'
  | 'write_off'
  | 'sale'
  | 'inventory_shortage'
  | 'inventory_surplus';

export const MOVEMENT_TYPE_LABELS: Record<StockMovementType, string> = {
  receipt: 'Приход',
  write_off: 'Списание',
  sale: 'Продажа',
  inventory_shortage: 'Недостача',
  inventory_surplus: 'Излишек',
};

export interface StockMovement {
  id: number;
  productId: number;
  supplyId: number | null;
  type: StockMovementType;
  /** Положительное — приход, отрицательное — расход */
  quantity: number;
  priceBuy: number | null;
  priceSell: number | null;
  reason: string | null;
  createdAt: string;
}