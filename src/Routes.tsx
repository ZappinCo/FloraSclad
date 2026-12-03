import { createBrowserRouter, Outlet } from "react-router";
import './index.css'
import { StoragePage } from "./pages/StoragePage";
import { BottomNav, type BottomNavItem } from "./components/BottomNav";
import { Box, House, ShoppingCart, Users } from "lucide-react";
import { ExamplePage } from "./pages/ExamplePage";
import path from "node:path";
import { AddGoodPage } from "./pages/AddGoodPage";

const items: BottomNavItem[] = [
  { to: '/', label: 'Главная', icon: <House />, end: true },
  { to: '/orders', label: 'Заказы', icon: <ShoppingCart />, badge: 3 },
  { to: '/storage', label: 'Склад', icon: <Box /> },
  { to: '/clients', label: 'Клиенты', icon: <Users /> },
];

function Root() {
  return (
    <>
      <Outlet />
      <BottomNav items={items} />
    </>
  );
}

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Root />,
    children: [
      {
        path: "/storage",
        element: <StoragePage />,
        children: [
        ]
      },
      {
        path: "/addgood",
        element: <AddGoodPage />
      },
      {
        path: "/example",
        element: <ExamplePage />,
      },

    ]
  },
]);