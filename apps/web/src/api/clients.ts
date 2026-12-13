import type {
  Client,
  ClientListItem,
  ClientsStats,
  CreateClientDateDto,
  CreateClientDto,
  CreateClientLinkDto,
  UpdateClientDto,
} from '@flora/shared';
import { http } from './client';

export function fetchClients(params: {
  filter?: 'all' | 'regular' | 'new';
  q?: string;
} = {}): Promise<ClientListItem[]> {
  const search = new URLSearchParams();
  if (params.filter && params.filter !== 'all') search.set('filter', params.filter);
  if (params.q) search.set('q', params.q);
  const qs = search.toString();
  return http(`/clients${qs ? `?${qs}` : ''}`);
}

export function fetchClientsStats(): Promise<ClientsStats> {
  return http('/clients/stats');
}

export function fetchClient(id: number): Promise<Client> {
  return http(`/clients/${id}`);
}

export function createClient(dto: CreateClientDto): Promise<Client> {
  return http('/clients', { method: 'POST', body: JSON.stringify(dto) });
}

export function updateClient(id: number, dto: UpdateClientDto): Promise<Client> {
  return http(`/clients/${id}`, { method: 'PATCH', body: JSON.stringify(dto) });
}

export function deleteClient(id: number): Promise<void> {
  return http(`/clients/${id}`, { method: 'DELETE' });
}

export function addClientLink(
  clientId: number,
  dto: CreateClientLinkDto,
): Promise<Client> {
  return http(`/clients/${clientId}/links`, {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export function removeClientLink(
  clientId: number,
  linkId: number,
): Promise<Client> {
  return http(`/clients/${clientId}/links/${linkId}`, { method: 'DELETE' });
}

export function addClientDate(
  clientId: number,
  dto: CreateClientDateDto,
): Promise<Client> {
  return http(`/clients/${clientId}/dates`, {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export function removeClientDate(
  clientId: number,
  dateId: number,
): Promise<Client> {
  return http(`/clients/${clientId}/dates/${dateId}`, { method: 'DELETE' });
}