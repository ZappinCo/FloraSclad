import type {
  DeliveryType,
  OrderStatus,
  PaymentStatus,
} from '../schemas/order';

export interface OrderItem {
  id: number;
  bouquetId: number | null;
  productId: number | null;
  name: string;
  quantity: number;
  pricePerUnit: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  recipientName: string | null;
  recipientPhone: string | null;
  clientId: number | null;
  clientName: string | null;
  deliveryType: DeliveryType;
  address: string | null;
  deliveryFrom: string;
  deliveryTo: string;
  itemsTotal: number;
  deliveryCost: number;
  discountId: number | null;
  discountName: string | null;
  discountPercent: number | null;
  discountAmount: number;
  totalCost: number;
  imageUrl: string | null;
  note: string | null;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface Discount {
  id: number;
  name: string;
  percent: number;
}

export interface OrderCalendarDay {
  /** YYYY-MM-DD в TZ клиента */
  date: string;
  count: number;
}

export interface OrderDashboard {
  /** Сумма totalCost доставленных сегодня заказов */
  revenue: number;
  /** Количество доставленных сегодня */
  deliveredCount: number;
  /** Заказы сегодня со статусом new/agreed (для бейджа в BottomNav) */
  pendingCount: number;
  /** Ближайшие 3 часа: new/agreed с deliveryFrom <= now+3h, включая просроченные */
  upcoming: Order[];
}