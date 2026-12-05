// src/components/ActionCard.tsx
import type { ReactNode } from 'react';
import { NavLink } from 'react-router';

export interface ActionCardProps {
  to: string;
  icon: ReactNode;
  label: string;
  /** Цвет фона: green (брендовый светлый) или beige (поверхностный песочный) */
  variant?: 'green' | 'beige';
}

export function ActionCard({ to, icon, label, variant = 'green' }: ActionCardProps) {
  const bgClass = variant === 'green' ? 'bg-brand-light' : 'bg-surface-secondary';

  return (
    <NavLink
      to={to}
      className={`flex flex-col items-center justify-center gap-2 rounded-2xl ${bgClass} p-6 transition hover:brightness-95 active:scale-95`}
    >
      {icon}
      <span className="text-body-md font-medium text-text-primary">{label}</span>
    </NavLink>
  );
}