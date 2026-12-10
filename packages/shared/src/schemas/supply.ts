import { z } from 'zod';

const MoneySchema = z
  .number()
  .nonnegative('Сумма не может быть отрицательной')
  .refine((v) => Math.round(v * 100) === v * 100, {
    message: 'Не более 2 знаков после запятой',
  });

export const SupplyItemInputSchema = z.object({
  productId: z.number().int().positive('Выберите товар'),
  quantity: z.number().int().positive('Количество > 0'),
  basePriceBuy: MoneySchema,
  priceSell: MoneySchema,
  coefficient: z.number().positive().nullable().optional(),
  expiryDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Формат: YYYY-MM-DD')
    .nullable()
    .optional(),
});
export type SupplyItemInput = z.infer<typeof SupplyItemInputSchema>;

export const CreateSupplyDocumentSchema = z.object({
  deliveryCost: MoneySchema,
  receivedAt: z.string().datetime().optional(),
  note: z.string().max(500).optional(),
  supplier: z.string().max(255).optional(),
  items: z.array(SupplyItemInputSchema).min(1, 'Добавьте хотя бы один товар'),
});
export type CreateSupplyDocumentDto = z.infer<typeof CreateSupplyDocumentSchema>;