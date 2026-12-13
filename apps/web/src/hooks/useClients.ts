import { useQuery } from '@tanstack/react-query';
import {
  fetchClient,
  fetchClients,
  fetchClientsStats,
} from '../api/clients';
import { fetchClientLinkTypes } from '../api/client-link-types';

export function useClients(params: {
  filter?: 'all' | 'regular' | 'new';
  q?: string;
} = {}) {
  return useQuery({
    queryKey: ['clients', 'list', params],
    queryFn: () => fetchClients(params),
    staleTime: 30_000,
  });
}

export function useClientsStats() {
  return useQuery({
    queryKey: ['clients', 'stats'],
    queryFn: fetchClientsStats,
    staleTime: 60_000,
  });
}

export function useClient(id: number) {
  return useQuery({
    queryKey: ['client', id],
    queryFn: () => fetchClient(id),
    enabled: Number.isFinite(id) && id > 0,
  });
}

export function useClientLinkTypes() {
  return useQuery({
    queryKey: ['client-link-types'],
    queryFn: fetchClientLinkTypes,
    staleTime: 60_000,
  });
}