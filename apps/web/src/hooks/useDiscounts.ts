import { useQuery } from '@tanstack/react-query';
import { fetchDiscounts } from '../api/discounts';

export function useDiscounts() {
  return useQuery({
    queryKey: ['discounts'],
    queryFn: fetchDiscounts,
    staleTime: 60_000,
  });
}