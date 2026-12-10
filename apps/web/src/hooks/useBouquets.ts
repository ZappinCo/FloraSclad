import { useQuery } from '@tanstack/react-query';
import { fetchBouquets, fetchBouquet } from '../api/bouquets';

export function useBouquets() {
  return useQuery({
    queryKey: ['bouquets'],
    queryFn: fetchBouquets,
    staleTime: 30_000,
  });
}

export function useBouquet(id: number) {
  return useQuery({
    queryKey: ['bouquet', id],
    queryFn: () => fetchBouquet(id),
    enabled: Number.isFinite(id) && id > 0,
  });
}