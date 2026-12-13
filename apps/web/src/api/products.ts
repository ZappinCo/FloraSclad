import type {
  CreateProductDto,
  GoodItem,
  GoodsType,
  StockMovement,
  UpdateProductDto,
  UpdateSupplyPriceDto,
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

export function fetchProductMovements(id: number): Promise<StockMovement[]> {
  return http(`/products/${id}/movements`);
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

export function updateSupplyPrice(
  productId: number,
  supplyId: number,
  dto: UpdateSupplyPriceDto,
): Promise<GoodItem> {
  return http(`/products/${productId}/supplies/${supplyId}/price`, {
    method: 'PATCH',
    body: JSON.stringify(dto),
  });
}