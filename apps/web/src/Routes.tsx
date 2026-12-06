import { createBrowserRouter, Outlet } from 'react-router';
import './index.css';
import { StoragePage } from './pages/StoragePage';
import { BottomNav, type BottomNavItem } from './components/BottomNav';
import { Box, House, ShoppingCart, Users } from 'lucide-react';
import { ExamplePage } from './pages/ExamplePage';
import { AddGoodPage } from './pages/AddGoodPage';
import { MainPage } from './pages/MainPage';
import { OrdersPage } from './pages/OrdersPage';
import { GoodDetailPage } from './pages/GoodDetailPage';
import { ClientsPage } from './pages/ClientsPage';
import { ClientDetailPage } from './pages/ClientDetailPage';
import { LoginPage } from './pages/LoginPage';
import { RequireAuth } from './auth/RequireAuth';
import { NotFoundPage } from './pages/NotFoundPage';

const items: BottomNavItem[] = [
  { to: '/', label: 'Главная', icon: <House />, end: true },
  { to: '/orders', label: 'Заказы', icon: <ShoppingCart />, badge: 3 },
  { to: '/storage', label: 'Склад', icon: <Box /> },
  { to: '/clients', label: 'Клиенты', icon: <Users /> },
];

function Root() {
  return (
    <div className="pb-20">
      <Outlet />
      <BottomNav items={items} />
    </div>
  );
}

const basename = import.meta.env.PROD ? '/FloraSclad' : '/';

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
          { path: 'orders', element: <OrdersPage /> },
          { path: 'example', element: <ExamplePage /> },
          { path: 'detailgood/:id', element: <GoodDetailPage /> },
          { path: 'clients', element: <ClientsPage /> },
          { path: 'client', element: <ClientDetailPage /> },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
],
  { basename }
);