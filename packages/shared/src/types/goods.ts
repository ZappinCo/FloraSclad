/**
 * Типы для модуля «Склад».
 * Используются и на бэке (NestJS), и на фронте (React).
 */

// ============================================================
// Базовые перечисления
// ============================================================

export type GoodsType = 'flowers' | 'grass' | 'package' | 'decor';

export const GOODS_TYPE_LABELS: Record<GoodsType, string> = {
  flowers: 'Цветы',
  grass: 'Зелень',
  package: 'Упаковка',
  decor: 'Декор',
};

// ============================================================
// Справочники (colors, sizes, coefficients)
// ============================================================

export interface Color {
  id: number;
  name: string;
}

export interface Size {
  id: number;
  lengthCm: number;
}

export interface Coefficient {
  id: number;
  value: number;
}

/**
 * Полный набор справочников — ответ GET /api/dictionaries.
 * Фронт использует его для инициализации креативных селектов.
 */
export interface Dictionaries {
  colors: Color[];
  sizes: Size[];
  coefficients: Coefficient[];
}

/**
 * Универсальный формат опции для SearchableSelect.
 * Не привязан к конкретной сущности — просто id + label + value.
 */
export interface DictionaryItem {
  id: number;
  label: string;
  value: string;
}

// ============================================================
// Партии (ProductSupply)
// ============================================================

export interface Supply {
  id: number;
  /** Сколько пришло в партии */
  quantity: number;
  /** Сколько осталось (уменьшается при списании/продаже) */
  quantityCurrent: number;
  /** Закупочная цена за единицу */
  priceBuy: number;
  /** Розничная цена за единицу */
  priceSell: number;
  /** Коэффициент наценки, применённый к партии */
  coefficient: number | null;
  /** Срок годности партии: YYYY-MM-DD или null */
  expiryDate: string | null;
  /** Когда партия поступила: ISO-строка */
  receivedAt: string;
}

// ============================================================
// Товар (Product)
// ============================================================

export interface GoodItem {
  id: number;
  name: string;
  type: GoodsType;

  /** Цвет (только для flowers) */
  color: Color | null;
  /** Размер/длина (только для flowers) */
  size: Size | null;

  /**
   * Типовой срок хранения в днях.
   * Используется для автоподстановки expiryDate при создании новой партии.
   * null — если для типа товара срок не задан (упаковка, декор).
   */
  shelfLifeDays: number | null;

  /** Все партии товара, отсортированы по receivedAt ASC */
  supplies: Supply[];

  /** Сумма quantityCurrent по всем партиям */
  totalQuantity: number;

  imageUrl: string | null;
  inventoryGroupId: number | null; 
  createdAt: string;
  updatedAt: string;
}

/**
 * Ответ при создании товара.
 * Совпадает с GoodItem, но supplies будет [] — партии добавляются отдельно.
 */
export type CreatedProduct = GoodItem;

// ============================================================
// Хелперы (могут пригодиться и на фронте, и на бэке)
// ============================================================

/**
 * Возвращает true, если у партии истёк срок годности.
 * Сравнение по дням — время отбрасывается.
 */
export function isSupplyExpired(supply: Supply, now: Date = new Date()): boolean {
  if (!supply.expiryDate) return false;
  const expiry = new Date(supply.expiryDate);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return expiry < today;
}

/**
 * Сколько дней осталось до истечения партии.
 * Отрицательное значение — партия просрочена.
 */
export function daysUntilExpiry(supply: Supply, now: Date = new Date()): number | null {
  if (!supply.expiryDate) return null;
  const expiry = new Date(supply.expiryDate);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = expiry.getTime() - today.getTime();
  return Math.round(diff / (1000 * 60 * 60 * 24));
}