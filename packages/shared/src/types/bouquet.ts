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
  imageUrl: string | null;
  workCost: number;
  itemsTotal: number;
  totalCost: number;
  /** null — букет собран и стоит на складе; ISO-дата — разобран */
  disassembledAt: string | null;
  items: BouquetItem[];
  createdAt: string;
}