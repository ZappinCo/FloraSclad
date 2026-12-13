import { useQuery } from '@tanstack/react-query';
import { fetchProductMovements } from '../api/products';

export function useProductMovements(id: number) {
  return useQuery({
    queryKey: ['product', id, 'movements'],
    queryFn: () => fetchProductMovements(id),
    enabled: Number.isFinite(id) && id > 0,
    staleTime: 30_000,
  });
}