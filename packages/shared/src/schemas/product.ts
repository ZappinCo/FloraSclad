import { z } from 'zod';

/**
 * Zod-схемы для модуля «Склад».
 * Используются:
 *  - на бэке — в ZodValidationPipe для @Body
 *  - на фронте — в react-hook-form / ручной валидации формы
 */

// ============================================================
// Базовые примитивы
// ============================================================

export const GoodsTypeSchema = z.enum(['flowers', 'grass', 'package', 'decor']);

/** Денежные суммы: неотрицательные числа, до 2 знаков после запятой */
const MoneySchema = z
  .number()
  .nonnegative('Сумма не может быть отрицательной')
  .refine((v) => Math.round(v * 100) === v * 100, {
    message: 'Не более 2 знаков после запятой',
  });

/** Коэффициент наценки: положительное число, обычно от 1 до 10 */
const CoefficientValueSchema = z
  .number()
  .positive('Коэффициент должен быть больше 0')
  .max(100, 'Коэффициент слишком большой');

// ============================================================
// Товар
// ============================================================

/**
 * Базовые поля товара без кросс-полевых проверок.
 * Из него выводятся CreateProductSchema (с refine) и UpdateProductSchema (partial).
 */
const ProductFieldsSchema = z.object({
  name: z.string().trim().min(1, 'Введите название').max(255, 'Слишком длинное название'),
  type: GoodsTypeSchema,
  colorId: z.number().int().positive().nullable().optional(),
  sizeId: z.number().int().positive().nullable().optional(),
  shelfLifeDays: z
    .number()
    .int()
    .positive('Срок хранения должен быть положительным')
    .max(365, 'Срок хранения слишком большой')
    .nullable()
    .optional(),
  imageUrl: z
    .string()
    .regex(/^\/uploads\/[\w.-]+$/, 'Некорректный путь к картинке')
    .nullable()
    .optional(),
});

export const CreateProductSchema = ProductFieldsSchema
  .refine(
    (v) => {
      // Для упаковки и декора цвет/размер не имеют смысла
      if (v.type === 'package' || v.type === 'decor') {
        return v.colorId == null && v.sizeId == null;
      }
      return true;
    },
    { message: 'Цвет и размер указываются только для цветов и зелени' },
  );

export type CreateProductDto = z.infer<typeof CreateProductSchema>;

/**
 * Редактирование товара. Все поля опциональны — PATCH.
 * type менять нельзя (лежит в основе складской логики и FEFO).
 */
export const UpdateProductSchema = ProductFieldsSchema
  .partial()
  .omit({ type: true });
export type UpdateProductDto = z.infer<typeof UpdateProductSchema>;

// ============================================================
// Партия
// ============================================================

export const CreateSupplySchema = z.object({
  quantity: z.number().int().positive('Количество должно быть больше 0'),
  priceBuy: MoneySchema,
  priceSell: MoneySchema,
  coefficient: CoefficientValueSchema.nullable().optional(),
  /** YYYY-MM-DD. Если не передано — бэк посчитает receivedAt + shelfLifeDays */
  expiryDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Формат даты: YYYY-MM-DD')
    .nullable()
    .optional(),
});
export type CreateSupplyDto = z.infer<typeof CreateSupplySchema>;

/**
 * Переоценка партии: меняем только цену продажи (и, опционально, коэффициент).
 * Закупочная цена исторического значения не меняется.
 */
export const UpdateSupplyPriceSchema = z.object({
  priceSell: MoneySchema,
  coefficient: CoefficientValueSchema.nullable().optional(),
});
export type UpdateSupplyPriceDto = z.infer<typeof UpdateSupplyPriceSchema>;

// ============================================================
// Списание
// ============================================================

export const WRITE_OFF_REASONS = [
  'expired',
  'damaged',
  'lost',
  'inventory',
  'other',
] as const;

export const WriteOffReasonSchema = z.enum(WRITE_OFF_REASONS);
export type WriteOffReason = z.infer<typeof WriteOffReasonSchema>;

export const WRITE_OFF_REASON_LABELS: Record<WriteOffReason, string> = {
  expired: 'Истёк срок годности',
  damaged: 'Повреждение',
  lost: 'Утеря',
  inventory: 'Инвентаризация',
  other: 'Другое',
};

export const WriteOffSchema = z.object({
  quantity: z.number().int().positive('Количество должно быть больше 0'),
  reason: WriteOffReasonSchema,
  comment: z.string().max(500).optional(),
});
export type WriteOffDto = z.infer<typeof WriteOffSchema>;

// ============================================================
// Справочники
// ============================================================

export const CreateColorSchema = z.object({
  name: z.string().trim().min(1, 'Введите название').max(80),
});
export type CreateColorDto = z.infer<typeof CreateColorSchema>;

export const CreateSizeSchema = z.object({
  lengthCm: z
    .number()
    .int()
    .positive('Длина должна быть положительной')
    .max(500, 'Слишком большая длина'),
});
export type CreateSizeDto = z.infer<typeof CreateSizeSchema>;

export const CreateCoefficientSchema = z.object({
  value: CoefficientValueSchema,
});
export type CreateCoefficientDto = z.infer<typeof CreateCoefficientSchema>;