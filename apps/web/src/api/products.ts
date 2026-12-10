import type {
  CreateProductDto,
  GoodItem,
  GoodsType,
  UpdateProductDto,
} from '@flora/shared';
import { http } from './client';

export function fetchProducts(params: {
  type?: GoodsType | 'all';
  q?: string;
} = {}): Promise<GoodItem[]> {
  const search = new URLSearchParams();
  if (params.type && params.type !== 'all') search.set('type', params.type);
  if (params.q) search.set('q', params.q);
  const qs = search.toString();
  return http(`/products${qs ? `?${qs}` : ''}`);
}

export function fetchProduct(id: number): Promise<GoodItem> {
  return http(`/products/${id}`);
}

export function createProduct(dto: CreateProductDto): Promise<GoodItem> {
  return http('/products', { method: 'POST', body: JSON.stringify(dto) });
}

export function updateProduct(
  id: number,
  dto: UpdateProductDto,
): Promise<GoodItem> {
  return http(`/products/${id}`, { method: 'PATCH', body: JSON.stringify(dto) });
}

export function deleteProduct(id: number): Promise<void> {
  return http(`/products/${id}`, { method: 'DELETE' });
}