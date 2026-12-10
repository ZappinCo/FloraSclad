import type {
  ChangePasswordDto,
  CreateUserDto,
  UpdateUserDto,
  UserPublic,
} from '@flora/shared';
import { http } from './client';

export function fetchUsers(): Promise<UserPublic[]> {
  return http('/users');
}

export function createUser(dto: CreateUserDto): Promise<UserPublic> {
  return http('/users', { method: 'POST', body: JSON.stringify(dto) });
}

export function updateUser(
  id: number,
  dto: UpdateUserDto,
): Promise<UserPublic> {
  return http(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(dto) });
}

export function changeUserPassword(
  id: number,
  dto: ChangePasswordDto,
): Promise<void> {
  return http(`/users/${id}/password`, {
    method: 'PATCH',
    body: JSON.stringify(dto),
  });
}

export function deleteUser(id: number): Promise<void> {
  return http(`/users/${id}`, { method: 'DELETE' });
}