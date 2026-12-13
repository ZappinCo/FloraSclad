import type { ClientLinkType } from '@flora/shared';
import { http } from './client';

export function fetchClientLinkTypes(): Promise<ClientLinkType[]> {
  return http('/client-link-types');
}

export function createClientLinkType(name: string): Promise<ClientLinkType> {
  return http('/client-link-types', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
}