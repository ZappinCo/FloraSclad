import type {
  BouquetDocument,
  BouquetFilter,
  BouquetStatus,
  CreateBouquetDto,
  UpdateBouquetDto,
} from '@flora/shared';
import { http } from './client';

export function fetchBouquets(
  filter: BouquetFilter = 'all',
): Promise<BouquetDocument[]> {
  return http(`/bouquets?filter=${filter}`);
}

export function fetchBouquet(id: number): Promise<BouquetDocument> {
  return http(`/bouquets/${id}`);
}

export function createBouquet(
  dto: CreateBouquetDto,
): Promise<BouquetDocument> {
  return http('/bouquets', { method: 'POST', body: JSON.stringify(dto) });
}

export function updateBouquet(
  id: number,
  dto: UpdateBouquetDto,
): Promise<BouquetDocument> {
  return http(`/bouquets/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(dto),
  });
}

export function updateBouquetStatus(
  id: number,
  status: BouquetStatus,
): Promise<BouquetDocument> {
  return http(`/bouquets/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function disassembleBouquet(id: number): Promise<BouquetDocument> {
  return http(`/bouquets/${id}/disassemble`, { method: 'PATCH' });
}

export function deleteBouquet(id: number): Promise<void> {
  return http(`/bouquets/${id}`, { method: 'DELETE' });
}