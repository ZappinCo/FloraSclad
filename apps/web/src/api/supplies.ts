import type { CreateSupplyDocumentDto, SupplyDocument } from '@flora/shared';
import { http } from './client';

export function fetchSupplies(): Promise<SupplyDocument[]> {
  return http('/supplies');
}

export function fetchSupply(id: number): Promise<SupplyDocument> {
  return http(`/supplies/${id}`);
}

export function createSupply(
  dto: CreateSupplyDocumentDto,
): Promise<SupplyDocument> {
  return http('/supplies', { method: 'POST', body: JSON.stringify(dto) });
}