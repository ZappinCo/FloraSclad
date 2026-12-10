import { z } from 'zod';

const MoneySchema = z
  .number()
  .nonnegative('Сумма не может быть отрицательной')
  .refine((v) => Math.round(v * 100) === v * 100, {
    message: 'Не более 2 знаков после запятой',
  });

export const BouquetItemInputSchema = z.object({
  productId: z.number().int().positive('Выберите товар'),
  quantity: z.number().int().positive('Количество > 0'),
});
export type BouquetItemInput = z.infer<typeof BouquetItemInputSchema>;

export const CreateBouquetSchema = z.object({
  name: z.string().trim().min(1, 'Введите название').max(255),
  workCost: MoneySchema,
  imageUrl: z
    .string()
    .regex(/^\/uploads\/[\w.-]+$/, 'Некорректный путь к картинке')
    .nullable()
    .optional(),
  items: z.array(BouquetItemInputSchema).min(1, 'Добавьте хотя бы один товар'),
});
export type CreateBouquetDto = z.infer<typeof CreateBouquetSchema>;