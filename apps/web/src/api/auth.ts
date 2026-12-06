import type { AuthResponse, LoginDto, RegisterDto, UserPublic } from '@flora/shared';
import { http } from './client';

export function apiLogin(dto: LoginDto): Promise<AuthResponse> {
  return http('/auth/login', { method: 'POST', body: JSON.stringify(dto) });
}

export function apiRegister(dto: RegisterDto): Promise<AuthResponse> {
  return http('/auth/register', { method: 'POST', body: JSON.stringify(dto) });
}

export function apiMe(token: string): Promise<UserPublic> {
  return http('/auth/me', { token });
}