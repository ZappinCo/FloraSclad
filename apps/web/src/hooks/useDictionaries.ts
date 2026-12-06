import { useQuery } from '@tanstack/react-query';
import { fetchDictionaries } from '../api/dictionaries';

export function useDictionaries() {
  return useQuery({
    queryKey: ['dictionaries'],
    queryFn: fetchDictionaries,
    staleTime: 60_000, // справочники меняются редко
  });
}