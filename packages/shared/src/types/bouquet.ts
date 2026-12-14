export type BouquetType = 'shop_window' | 'order';
export type BouquetStatus = 'not_agreed' | 'agreed';
export type BouquetFilter =
  | 'all'
  | 'shop_window'
  | 'order'
  | 'not_agreed'
  | 'empty';

export const BOUQUET_TYPE_LABELS: Record<BouquetType, string> = {
  shop_window: 'Витрина',
  order: 'К заказу',
};

export const BOUQUET_STATUS_LABELS: Record<BouquetStatus, string> = {
  not_agreed: 'Не согласован',
  agreed: 'Согласован',
};

export interface BouquetItem {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  pricePerUnit: number;
  lineTotal: number;
}

export interface BouquetDocument {
  id: number;
  name: string;
  type: BouquetType;
  status: BouquetStatus;
  imageUrl: string | null;
  referenceUrl: string | null;
  customerNote: string | null;
  requestedPrice: number | null;
  workCost: number;
  itemsTotal: number;
  totalCost: number;
  disassembledAt: string | null;
  /** true — букет есть в доставленном заказе, редактировать нельзя */
  isSold: boolean;
  items: BouquetItem[];
  createdAt: string;
  updatedAt: string;
}