import { z } from 'zod';

const MoneySchema = z
  .number()
  .nonnegative('Сумма не может быть отрицательной')
  .refine((v) => Math.round(v * 100) === v * 100, {
    message: 'Не более 2 знаков после запятой',
  });

export const DELIVERY_TYPES = ['delivery', 'pickup'] as const;
export const DeliveryTypeSchema = z.enum(DELIVERY_TYPES);
export type DeliveryType = z.infer<typeof DeliveryTypeSchema>;

export const DELIVERY_TYPE_LABELS: Record<DeliveryType, string> = {
  delivery: 'Доставка',
  pickup: 'Самовывоз',
};

export const ORDER_STATUSES = [
  'new',
  'agreed',
  'delivered',
  'cancelled',
] as const;
export const OrderStatusSchema = z.enum(ORDER_STATUSES);
export type OrderStatus = z.infer<typeof OrderStatusSchema>;

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'Новый',
  agreed: 'Согласован',
  delivered: 'Доставлен',
  cancelled: 'Отменён',
};

export const PAYMENT_STATUSES = ['unpaid', 'paid'] as const;
export const PaymentStatusSchema = z.enum(PAYMENT_STATUSES);
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: 'Не оплачен',
  paid: 'Оплачен',
};

/** Системный клиент для продаж из магазина */
export const SHOP_CLIENT_NAME = 'Из магазина';

// ---- Позиции заказа ----

export const OrderItemInputSchema = z.union([
  z.object({
    type: z.literal('bouquet'),
    bouquetId: z.number().int().positive(),
    quantity: z.literal(1).default(1),
  }),
  z.object({
    type: z.literal('product'),
    productId: z.number().int().positive(),
    quantity: z.number().positive('Количество > 0'), // ← без .int()
  }),
]);
export type OrderItemInput = z.infer<typeof OrderItemInputSchema>;

export const CreateOrderSchema = z
  .object({
    recipientName: z.string().trim().max(255).nullable().optional(),
    recipientPhone: z.string().trim().max(50).nullable().optional(),
    clientId: z.number().int().positive().nullable().optional(),
    deliveryType: DeliveryTypeSchema,
    address: z.string().trim().max(500).nullable().optional(),
    deliveryFrom: z.string().datetime(),
    deliveryTo: z.string().datetime(),
    deliveryCost: MoneySchema.default(0),
    discountId: z.number().int().positive().nullable().optional(),
    imageUrl: z
      .string()
      .regex(/^\/uploads\/[\w.-]+$/, 'Некорректный путь к картинке')
      .nullable()
      .optional(),
    note: z.string().max(500).optional(),
    items: z.array(OrderItemInputSchema).min(1, 'Добавьте хотя бы одну позицию'),
  })
  .refine((v) => new Date(v.deliveryFrom) < new Date(v.deliveryTo), {
    message: 'Конец интервала должен быть позже начала',
    path: ['deliveryTo'],
  });
export type CreateOrderDto = z.infer<typeof CreateOrderSchema>;

export const UpdateOrderSchema = z.object({
  recipientName: z.string().trim().max(255).nullable().optional(),
  recipientPhone: z.string().trim().max(50).nullable().optional(),
  clientId: z.number().int().positive().nullable().optional(),
  deliveryType: DeliveryTypeSchema.optional(),
  address: z.string().trim().max(500).nullable().optional(),
  deliveryFrom: z.string().datetime().optional(),
  deliveryTo: z.string().datetime().optional(),
  deliveryCost: MoneySchema.optional(),
  discountId: z.number().int().positive().nullable().optional(),
  imageUrl: z
    .string()
    .regex(/^\/uploads\/[\w.-]+$/, 'Некорректный путь к картинке')
    .nullable()
    .optional(),
  note: z.string().max(500).optional(),
  items: z.array(OrderItemInputSchema).min(1).optional(),
});
export type UpdateOrderDto = z.infer<typeof UpdateOrderSchema>;

export const UpdateOrderStatusSchema = z
  .object({
    status: OrderStatusSchema.optional(),
    paymentStatus: PaymentStatusSchema.optional(),
  })
  .refine((v) => v.status !== undefined || v.paymentStatus !== undefined, {
    message: 'Укажите хотя бы один статус',
  });
export type UpdateOrderStatusDto = z.infer<typeof UpdateOrderStatusSchema>;

// ---- Продажа из магазина ----

export const QuickSaleItemSchema = z.union([
  z.object({
    type: z.literal('bouquet'),
    bouquetId: z.number().int().positive(),
    quantity: z.literal(1).default(1),
  }),
  z.object({
    type: z.literal('product'),
    productId: z.number().int().positive(),
    quantity: z.number().positive('Количество > 0'),
  }),
]);
export type QuickSaleItem = z.infer<typeof QuickSaleItemSchema>;

export const QuickSaleSchema = z.object({
  items: z.array(QuickSaleItemSchema).min(1, 'Добавьте хотя бы одну позицию'),
  paymentStatus: PaymentStatusSchema.optional().default('paid'),
  note: z.string().max(500).optional(),
});
export type QuickSaleDto = z.infer<typeof QuickSaleSchema>;

// ---- Скидки ----

export const CreateDiscountSchema = z.object({
  name: z.string().trim().max(50).optional(),
  percent: z.number().positive('Процент > 0').max(100, 'Не более 100%'),
});
export type CreateDiscountDto = z.infer<typeof CreateDiscountSchema>;