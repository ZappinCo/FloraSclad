export type InventoryStatus = 'in_progress' | 'completed' | 'cancelled';

export interface InventoryGroup {
  id: number;
  name: string;
  type: 'flowers' | 'grass';
  colorId: number | null;
  colorName: string | null;
}

export interface InventoryItem {
  id: number;
  groupId: number | null;
  groupName: string;
  type: 'flowers' | 'grass';
  colorName: string | null;
  accountingQuantity: number;
  actualQuantity: number | null;
  discrepancy: number | null;
  appliedDifference: number | null;
  surplusProductId: number | null;
  surplusPriceBuy: number | null;
  addedManually: boolean;
  note: string | null;
}

export interface InventorySummary {
  totalItems: number;
  countedItems: number;
  matches: number;
  shortageUnits: number;
  surplusUnits: number;
  /** Финансовое расхождение по себестоимости: (shortage + surplus) × priceBuy */
  shortageCost: number;
  surplusCost: number;
}

export interface Inventory {
  id: number;
  status: InventoryStatus;
  startedAt: string;
  completedAt: string | null;
  note: string | null;
  items: InventoryItem[];
  summary: InventorySummary;
}