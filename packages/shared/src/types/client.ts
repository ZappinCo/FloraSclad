import type { OrderStatus } from '../schemas/order';

export type ClientDateIcon = 'gift' | 'heart' | 'flower' | 'calendar';

export interface ClientLinkType {
  id: number;
  name: string;
}

export interface ClientLink {
  id: number;
  typeId: number;
  typeName: string;
  value: string;
}

export interface ClientDate {
  id: number;
  /** YYYY-MM-DD */
  date: string;
  label: string;
  iconType: ClientDateIcon | null;
}

export interface ClientStats {
  totalOrders: number;
  totalSpent: number;
  averageCheck: number;
  lastOrderDate: string | null;
  isRegular: boolean;
}

/** Урезанная карточка заказа для страницы клиента */
export interface ClientOrderSummary {
  id: number;
  /** Название = перечень позиций через «+» */
  title: string;
  totalCost: number;
  deliveryFrom: string;
  status: OrderStatus;
}

export interface Client {
  id: number;
  name: string;
  phone: string | null;
  address: string | null;
  comment: string | null;
  links: ClientLink[];
  dates: ClientDate[];
  stats: ClientStats;
  orders: ClientOrderSummary[];
  createdAt: string;
}

export interface ClientListItem {
  id: number;
  name: string;
  phone: string | null;
  address: string | null;
  ordersCount: number;
  totalSpent: number;
  lastOrderDate: string | null;
  isRegular: boolean;
}

export interface ClientsStats {
  total: number;
  regular: number;
}