import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  fetchOrder,
  fetchOrders,
  fetchOrdersCalendar,
  fetchOrdersDashboard,
} from '../api/orders';
import type { OrderStatus } from '@flora/shared';

export function useOrders(
  params: { from?: string; to?: string; status?: OrderStatus } = {},
) {
  return useQuery({
    queryKey: ['orders', 'list', params],
    queryFn: () => fetchOrders(params),
    staleTime: 30_000,
  });
}

export function useOrdersCalendar(params: {
  from: string;
  to: string;
  timezone?: string;
}) {
  return useQuery({
    queryKey: ['orders', 'calendar', params],
    queryFn: () => fetchOrdersCalendar(params),
    staleTime: 60_000,
    enabled: !!params.from && !!params.to,
  });
}

export function useOrdersDashboard() {
  const params = useMemo(() => {
    const now = new Date();
    const start = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      0,
      0,
      0,
      0,
    );
    const end = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59,
      999,
    );
    return { from: start.toISOString(), to: end.toISOString() };
  }, []);

  return useQuery({
    queryKey: ['orders', 'dashboard', params],
    queryFn: () => fetchOrdersDashboard(params),
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
}

export function useOrder(id: number) {
  return useQuery({
    queryKey: ['order', id],
    queryFn: () => fetchOrder(id),
    enabled: Number.isFinite(id) && id > 0,
  });
}