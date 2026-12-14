import { useQuery } from '@tanstack/react-query';
import { fetchBouquet, fetchBouquets } from '../api/bouquets';
import type { BouquetFilter } from '@flora/shared';

export function useBouquets(filter: BouquetFilter = 'all') {
  return useQuery({
    queryKey: ['bouquets', 'list', filter],
    queryFn: () => fetchBouquets(filter),
    staleTime: 30_000,
  });
}

export function useBouquet(id: number) {
  return useQuery({
    queryKey: ['bouquet', id],
    queryFn: () => fetchBouquet(id),
    enabled: Number.isFinite(id) && id > 0,
    staleTime: 0,
  });
}