import type { CreateDiscountDto, Discount } from '@flora/shared';
import { http } from './client';

export function fetchDiscounts(): Promise<Discount[]> {
  return http('/discounts');
}

export function createDiscount(dto: CreateDiscountDto): Promise<Discount> {
  return http('/discounts', { method: 'POST', body: JSON.stringify(dto) });
}