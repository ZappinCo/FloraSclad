import { createBrowserRouter, Outlet } from 'react-router';
import './index.css';
import { StoragePage } from './pages/StoragePage';
import { BottomNav, type BottomNavItem } from './components/BottomNav';
import { Box, House, ShoppingCart, Sparkles, UserCog, Users } from 'lucide-react';
import { ExamplePage } from './pages/ExamplePage';
import { AddGoodPage } from './pages/AddGoodPage';
import { EditGoodPage } from './pages/EditGoodPage';
import { MainPage } from './pages/MainPage';
import { OrdersPage } from './pages/OrdersPage';
import { OrderCreatePage } from './pages/OrderCreatePage';
import { OrderDetailPage } from './pages/OrderDetailPage';
import { OrderEditPage } from './pages/OrderEditPage';
import { GoodDetailPage } from './pages/GoodDetailPage';
import { ClientsPage } from './pages/ClientsPage';
import { ClientDetailPage } from './pages/ClientDetailPage';
import { LoginPage } from './pages/LoginPage';
import { UsersPage } from './pages/UsersPage';
import { SuppliesPage } from './pages/SuppliesPage';
import { SupplyCreatePage } from './pages/SupplyCreatePage';
import { SupplyDetailPage } from './pages/SupplyDetailPage';
import { BouquetsPage } from './pages/BouquetsPage';
import { BouquetCreatePage } from './pages/BouquetCreatePage';
import { BouquetDetailPage } from './pages/BouquetDetailPage';
import { RequireAuth } from './auth/RequireAuth';
import { NotFoundPage } from './pages/NotFoundPage';
import { useAuth } from './auth/AuthContext';
import { useOrdersDashboard } from './hooks/useOrders';
import { InventoriesPage } from './pages/InventoriesPage';
import { InventoryPage } from './pages/InventoryPage';
import { MovementHistoryPage } from './pages/MovementHistoryPage';
import { BouquetEditPage } from './pages/BouquetEditPage';

function Root() {
  const { user } = useAuth();
  const { data: dashboard } = useOrdersDashboard();
  const ordersBadge = dashboard?.pendingCount ?? 0;

  const items: BottomNavItem[] = [
    { to: '/', label: 'Главная', icon: <House />, end: true },
    {
      to: '/orders',
      label: 'Заказы',
      icon: <ShoppingCart />,
      badge: ordersBadge > 0 ? ordersBadge : undefined,
    },
    { to: '/storage', label: 'Склад', icon: <Box /> },
    { to: '/bouquets', label: 'Букеты', icon: <Sparkles /> },
    { to: '/clients', label: 'Клиенты', icon: <Users /> },
    ...(user?.role === 'admin'
      ? [
        {
          to: '/users',
          label: 'Сотрудники',
          icon: <UserCog />,
        } as BottomNavItem,
      ]
      : []),
  ];

  return (
    <div className="pb-20">
      <Outlet />
      <BottomNav items={items} />
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/',
    element: <RequireAuth />,
    children: [
      {
        element: <Root />,
        children: [
          { index: true, element: <MainPage /> },
          { path: 'storage', element: <StoragePage /> },
          { path: 'addgood', element: <AddGoodPage /> },
          { path: 'editgood/:id', element: <EditGoodPage /> },
          { path: 'orders', element: <OrdersPage /> },
          { path: 'orders/new', element: <OrderCreatePage /> },
          { path: 'orders/:id', element: <OrderDetailPage /> },
          { path: 'orders/:id/edit', element: <OrderEditPage /> },
          { path: 'example', element: <ExamplePage /> },
          { path: 'detailgood/:id', element: <GoodDetailPage /> },
          { path: 'clients', element: <ClientsPage /> },
          { path: 'clients/:id', element: <ClientDetailPage /> },
          { path: 'client', element: <ClientDetailPage /> },
          { path: 'users', element: <UsersPage /> },
          { path: 'supplies', element: <SuppliesPage /> },
          { path: 'supplies/new', element: <SupplyCreatePage /> },
          { path: 'supplies/:id', element: <SupplyDetailPage /> },
          { path: 'bouquets', element: <BouquetsPage /> },
          { path: 'bouquets/new', element: <BouquetCreatePage /> },
          { path: 'bouquets/:id', element: <BouquetDetailPage /> },
          { path: 'bouquets/:id/edit', element: <BouquetEditPage /> },
          { path: 'inventories', element: <InventoriesPage /> },
          { path: 'inventories/:id', element: <InventoryPage /> },
          { path: 'detailgood/:id/movements', element: <MovementHistoryPage /> },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
]);