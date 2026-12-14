import type {
  CreateOrderDto,
  Order,
  OrderCalendarDay,
  OrderDashboard,
  OrderStatus,
  QuickSaleDto,
  UpdateOrderDto,
  UpdateOrderStatusDto,
} from '@flora/shared';
import { http } from './client';

export function fetchOrders(params: {
  from?: string;
  to?: string;
  status?: OrderStatus;
} = {}): Promise<Order[]> {
  const search = new URLSearchParams();
  if (params.from) search.set('from', params.from);
  if (params.to) search.set('to', params.to);
  if (params.status) search.set('status', params.status);
  const qs = search.toString();
  return http(`/orders${qs ? `?${qs}` : ''}`);
}

export function fetchOrdersCalendar(params: {
  from: string;
  to: string;
  timezone?: string;
}): Promise<OrderCalendarDay[]> {
  const search = new URLSearchParams();
  search.set('from', params.from);
  search.set('to', params.to);
  if (params.timezone) search.set('timezone', params.timezone);
  return http(`/orders/calendar?${search.toString()}`);
}

export function fetchOrdersDashboard(params: {
  from: string;
  to: string;
  upcomingHours?: number;
}): Promise<OrderDashboard> {
  const search = new URLSearchParams();
  search.set('from', params.from);
  search.set('to', params.to);
  if (params.upcomingHours != null) {
    search.set('upcomingHours', String(params.upcomingHours));
  }
  return http(`/orders/dashboard?${search.toString()}`);
}

export function fetchOrder(id: number): Promise<Order> {
  return http(`/orders/${id}`);
}

export function createOrder(dto: CreateOrderDto): Promise<Order> {
  return http('/orders', { method: 'POST', body: JSON.stringify(dto) });
}

export function quickSale(dto: QuickSaleDto): Promise<Order> {
  return http('/orders/quick-sale', {
    method: 'POST',
    body: JSON.stringify(dto),
  });
}

export function updateOrder(id: number, dto: UpdateOrderDto): Promise<Order> {
  return http(`/orders/${id}`, { method: 'PATCH', body: JSON.stringify(dto) });
}

export function updateOrderStatus(
  id: number,
  dto: UpdateOrderStatusDto,
): Promise<Order> {
  return http(`/orders/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify(dto),
  });
}

export function deleteOrder(id: number): Promise<void> {
  return http(`/orders/${id}`, { method: 'DELETE' });
}