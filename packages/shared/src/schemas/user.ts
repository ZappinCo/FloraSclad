import { z } from 'zod';
import { UserRoleSchema } from './auth';

export const CreateUserSchema = z.object({
  email: z.string().email('Некорректный email'),
  password: z.string().min(6, 'Минимум 6 символов'),
  name: z.string().trim().min(2, 'Минимум 2 символа'),
  role: UserRoleSchema,
});
export type CreateUserDto = z.infer<typeof CreateUserSchema>;

export const UpdateUserSchema = z.object({
  name: z.string().trim().min(2, 'Минимум 2 символа').optional(),
  role: UserRoleSchema.optional(),
});
export type UpdateUserDto = z.infer<typeof UpdateUserSchema>;

export const ChangePasswordSchema = z.object({
  password: z.string().min(6, 'Минимум 6 символов'),
});
export type ChangePasswordDto = z.infer<typeof ChangePasswordSchema>;