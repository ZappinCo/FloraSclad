import type { CreateInventoryGroupDto, InventoryGroup } from '@flora/shared';
import { http } from './client';

export function fetchInventoryGroups(): Promise<InventoryGroup[]> {
  return http('/inventory-groups');
}

export function createInventoryGroup(
  dto: CreateInventoryGroupDto,
): Promise<InventoryGroup> {
  return http('/inventory-groups', {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}