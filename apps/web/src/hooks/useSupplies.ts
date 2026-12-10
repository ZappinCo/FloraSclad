import { useQuery } from '@tanstack/react-query';
import { fetchSupplies, fetchSupply } from '../api/supplies';

export function useSupplies() {
  return useQuery({
    queryKey: ['supplies'],
    queryFn: fetchSupplies,
    staleTime: 30_000,
  });
}

export function useSupply(id: number) {
  return useQuery({
    queryKey: ['supply', id],
    queryFn: () => fetchSupply(id),
    enabled: Number.isFinite(id) && id > 0,
  });
}