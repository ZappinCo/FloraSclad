import type {
  AddInventoryItemDto,
  FinishInventoryDto,
  Inventory,
  UpdateInventoryItemDto,
} from '@flora/shared';
import { http } from './client';

export function fetchInventories(): Promise<Inventory[]> {
  return http('/inventories');
}

export function fetchCurrentInventory(): Promise<Inventory | null> {
  return http('/inventories/current');
}

export function fetchInventory(id: number): Promise<Inventory> {
  return http(`/inventories/${id}`);
}

export function createInventory(): Promise<Inventory> {
  return http('/inventories', { method: 'POST' });
}

export function updateInventoryItem(
  inventoryId: number,
  itemId: number,
  dto: UpdateInventoryItemDto,
): Promise<Inventory> {
  return http(`/inventories/${inventoryId}/items/${itemId}`, {
    method: 'PATCH',
    body: JSON.stringify(dto),
  });
}

export function addInventoryItem(
  inventoryId: number,
  dto: AddInventoryItemDto,
): Promise<Inventory> {
  return http(`/inventories/${inventoryId}/items`, {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export function removeInventoryItem(
  inventoryId: number,
  itemId: number,
): Promise<Inventory> {
  return http(`/inventories/${inventoryId}/items/${itemId}`, {
    method: 'DELETE',
  });
}

export function finishInventory(
  id: number,
  dto: FinishInventoryDto,
): Promise<Inventory> {
  return http(`/inventories/${id}/finish`, {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export function cancelInventory(id: number): Promise<Inventory> {
  return http(`/inventories/${id}/cancel`, { method: 'POST' });
}