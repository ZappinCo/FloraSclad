import { z } from 'zod';

export const UpdateInventoryItemSchema = z.object({
  actualQuantity: z.number().int().nonnegative().nullable(),
  note: z.string().max(500).nullable().optional(),
});
export type UpdateInventoryItemDto = z.infer<typeof UpdateInventoryItemSchema>;

export const AddInventoryItemSchema = z.object({
  groupId: z.number().int().positive(),
});
export type AddInventoryItemDto = z.infer<typeof AddInventoryItemSchema>;

const FinishItemSchema = z.object({
  itemId: z.number().int().positive(),
  surplusProductId: z.number().int().positive().nullable().optional(),
  surplusPriceBuy: z.number().nonnegative().nullable().optional(),
});

export const FinishInventorySchema = z.object({
  items: z.array(FinishItemSchema).optional(),
});
export type FinishInventoryDto = z.infer<typeof FinishInventorySchema>;

export const CreateInventoryGroupSchema = z.object({
  name: z.string().trim().min(1).max(100),
  type: z.enum(['flowers', 'grass']),
  colorId: z.number().int().positive().nullable().optional(),
});
export type CreateInventoryGroupDto = z.infer<typeof CreateInventoryGroupSchema>;