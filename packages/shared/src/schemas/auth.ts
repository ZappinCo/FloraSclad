import { z } from 'zod';

export const UserRoleSchema = z.enum(['admin', 'florist']);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Администратор',
  florist: 'Флорист',
};

export const RegisterSchema = z.object({
  email: z.string().email('Некорректный email'),
  password: z.string().min(6, 'Минимум 6 символов'),
  name: z.string().min(2, 'Минимум 2 символа'),
  role: UserRoleSchema.optional(),
});
export type RegisterDto = z.infer<typeof RegisterSchema>;

export const LoginSchema = z.object({
  email: z.string().email('Некорректный email'),
  password: z.string().min(1, 'Введите пароль'),
});
export type LoginDto = z.infer<typeof LoginSchema>;

export interface UserPublic {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  user: UserPublic;
}

export interface JwtPayload {
  sub: number;
  email: string;
  role: UserRole;
}