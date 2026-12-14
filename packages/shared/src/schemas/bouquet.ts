import { z } from 'zod';

const MoneySchema = z
  .number()
  .nonnegative('Сумма не может быть отрицательной')
  .refine((v) => Math.round(v * 100) === v * 100, {
    message: 'Не более 2 знаков после запятой',
  });

export const BouquetTypeSchema = z.enum(['shop_window', 'order']);
export const BouquetStatusSchema = z.enum(['not_agreed', 'agreed']);

const ImageUrlSchema = z
  .string()
  .regex(/^\/uploads\/[\w.-]+$/, 'Некорректный путь к картинке')
  .nullable()
  .optional();

export const BouquetItemInputSchema = z.object({
  productId: z.number().int().positive('Выберите товар'),
  quantity: z.number().positive('Количество > 0'), // ← без .int()
});
export type BouquetItemInput = z.infer<typeof BouquetItemInputSchema>;

export const CreateBouquetSchema = z.object({
  name: z.string().trim().min(1, 'Введите название').max(255),
  type: BouquetTypeSchema.default('shop_window'),
  workCost: MoneySchema.default(0),
  imageUrl: ImageUrlSchema,
  referenceUrl: ImageUrlSchema,
  customerNote: z.string().trim().max(2000).nullable().optional(),
  requestedPrice: MoneySchema.nullable().optional(),
  items: z.array(BouquetItemInputSchema).default([]),
});
export type CreateBouquetDto = z.infer<typeof CreateBouquetSchema>;

export const UpdateBouquetSchema = z.object({
  name: z.string().trim().min(1).max(255).optional(),
  workCost: MoneySchema.optional(),
  imageUrl: ImageUrlSchema,
  referenceUrl: ImageUrlSchema,
  customerNote: z.string().trim().max(2000).nullable().optional(),
  requestedPrice: MoneySchema.nullable().optional(),
  items: z.array(BouquetItemInputSchema).optional(),
});
export type UpdateBouquetDto = z.infer<typeof UpdateBouquetSchema>;

export const UpdateBouquetStatusSchema = z.object({
  status: BouquetStatusSchema,
});
export type UpdateBouquetStatusDto = z.infer<typeof UpdateBouquetStatusSchema>;