import { z } from 'zod';

const PhoneSchema = z.string().trim().max(50);
const AddressSchema = z.string().trim().max(500);
const CommentSchema = z.string().trim().max(2000);

export const CreateClientSchema = z.object({
  name: z.string().trim().min(1, 'Введите имя').max(255),
  phone: PhoneSchema.nullable().optional(),
  address: AddressSchema.nullable().optional(),
  comment: CommentSchema.nullable().optional(),
});
export type CreateClientDto = z.infer<typeof CreateClientSchema>;

export const UpdateClientSchema = CreateClientSchema.partial();
export type UpdateClientDto = z.infer<typeof UpdateClientSchema>;

export const CreateClientLinkSchema = z.object({
  typeId: z.number().int().positive('Выберите тип'),
  value: z.string().trim().min(1, 'Укажите значение').max(500),
});
export type CreateClientLinkDto = z.infer<typeof CreateClientLinkSchema>;

export const CreateClientLinkTypeSchema = z.object({
  name: z.string().trim().min(1, 'Введите название').max(50),
});
export type CreateClientLinkTypeDto = z.infer<typeof CreateClientLinkTypeSchema>;

export const CLIENT_DATE_ICONS = ['gift', 'heart', 'flower', 'calendar'] as const;
export const ClientDateIconSchema = z.enum(CLIENT_DATE_ICONS);

export const CreateClientDateSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Формат: YYYY-MM-DD'),
  label: z.string().trim().min(1, 'Введите описание').max(255),
  iconType: ClientDateIconSchema.nullable().optional(),
});
export type CreateClientDateDto = z.infer<typeof CreateClientDateSchema>;