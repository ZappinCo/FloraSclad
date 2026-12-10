import type { BouquetDocument, CreateBouquetDto } from '@flora/shared';
import { http } from './client';

export function fetchBouquets(): Promise<BouquetDocument[]> {
  return http('/bouquets');
}

export function fetchBouquet(id: number): Promise<BouquetDocument> {
  return http(`/bouquets/${id}`);
}

export function createBouquet(
  dto: CreateBouquetDto,
): Promise<BouquetDocument> {
  return http('/bouquets', { method: 'POST', body: JSON.stringify(dto) });
}

export function disassembleBouquet(id: number): Promise<BouquetDocument> {
  return http(`/bouquets/${id}/disassemble`, { method: 'PATCH' });
}

export function deleteBouquet(id: number): Promise<void> {
  return http(`/bouquets/${id}`, { method: 'DELETE' });
}