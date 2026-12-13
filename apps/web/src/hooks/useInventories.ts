import { useQuery } from '@tanstack/react-query';
import {
  fetchCurrentInventory,
  fetchInventories,
  fetchInventory,
} from '../api/inventories';
import { fetchInventoryGroups } from '../api/inventory-groups';

export function useInventories() {
  return useQuery({
    queryKey: ['inventories'],
    queryFn: fetchInventories,
    staleTime: 30_000,
  });
}

export function useCurrentInventory() {
  return useQuery({
    queryKey: ['inventory', 'current'],
    queryFn: fetchCurrentInventory,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });
}

export function useInventory(id: number) {
  return useQuery({
    queryKey: ['inventory', id],
    queryFn: () => fetchInventory(id),
    enabled: Number.isFinite(id) && id > 0,
    staleTime: 0,
  });
}

export function useInventoryGroups() {
  return useQuery({
    queryKey: ['inventory-groups'],
    queryFn: fetchInventoryGroups,
    staleTime: 60_000,
  });
}