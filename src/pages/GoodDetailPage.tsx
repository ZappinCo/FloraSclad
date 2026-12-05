// src/pages/GoodDetailPage.tsx
import {
  ChevronLeft,
  MoreHorizontal,
  Tag,
  Coins,
  Package,
  Calendar,
  CheckCircle2,
  Clock,
  Pencil,
  PlusCircle,
  MinusCircle,
  History,
  ChevronRight,
} from 'lucide-react';
import { useNavigate } from 'react-router';
import type { GoodFlower, GoodItem, GoodsType } from '../type/goods';

// Данные из вашего мока для примера
const MOCK_ITEM: GoodFlower = {
  type: 'flowers',
  name: 'Роза Mondial',
  color: 'Белая',
  length: 60,
  supplies: [
    { date: new Date('2023-11-25'), count: 10, priceBuy: 140, priceSell: 450 }, // Активная
    { date: new Date('2023-11-30'), count: 25, priceBuy: 125, priceSell: 400 }, // Следующая
  ],
};

const typeLabels: Record<GoodsType, string> = {
  all: 'Все',
  flowers: 'Цветы',
  grass: 'Зелень',
  package: 'Упаковка',
  decor: 'Декор',
};

export function GoodDetailPage({ item = MOCK_ITEM }: { item?: GoodItem | GoodFlower }) {
  const navigate = useNavigate();

  // Проверка, является ли товар цветком
  const isFlower = (good: GoodItem | GoodFlower): good is GoodFlower => 'color' in good;

  // Вычисляем общий остаток
  const totalCount = item.supplies.reduce((acc, s) => acc + s.count, 0);

  // Берем первую партию как активную (в реальности нужно смотреть по датам)
  const activeSupply = item.supplies[0];
  const currentPrice = activeSupply ? activeSupply.priceSell : 0;

  return (
    <main className="mx-auto max-w-md p-5 pb-24 flex flex-col gap-6">
      {/* ================= Header ================= */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="p-1 -ml-1 text-text-primary hover:bg-surface rounded-full transition-colors"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <h1 className="text-heading-1 text-text-primary tracking-tight">{item.name}</h1>
        </div>
        <button className="p-1 text-text-primary hover:bg-surface rounded-full transition-colors">
          <MoreHorizontal className="h-6 w-6" />
        </button>
      </header>

      {/* ================= Info ================= */}
      <section className="flex gap-4">
        {/* Фото */}
        <div className="h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-surface">
          <img
            src="https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&q=80&w=200&h=200"
            alt={item.name}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Характеристики */}
        <div className="flex flex-col gap-2 justify-center">
          <div className="text-body-md text-text-secondary">
            {isFlower(item) && (
              <span>{item.color} {item.length ? `• ${item.length} см` : ''}</span>
            )}
          </div>
          <div>
            <span className="badge badge-neutral gap-1">
              <Tag className="h-3 w-3" />
              {typeLabels[item.type]}
            </span>
          </div>
        </div>
      </section>

      {/* ================= Stats ================= */}
      <section className="bg-brand-light rounded-2xl p-4 flex divide-x divide-brand-secondary/20">
        <div className="flex-1 flex flex-col gap-1 items-start px-2">
          <div className="flex items-center gap-1.5 text-body-sm text-text-secondary">
            <Coins className="h-4 w-4" />
            Текущая цена
          </div>
          <div className="text-heading-1 text-text-primary">
            {currentPrice} ₽
          </div>
        </div>
        <div className="flex-1 flex flex-col gap-1 items-start pl-4">
          <div className="flex items-center gap-1.5 text-body-sm text-text-secondary">
            <Package className="h-4 w-4" />
            Общий остаток
          </div>
          <div className="text-heading-1 text-text-primary">
            {totalCount} шт.
          </div>
        </div>
      </section>

      {/* ================= Batches (Партии) ================= */}
      <section className="flex flex-col gap-3">
        <h2 className="text-heading-2 text-text-primary">Партии товара</h2>

        <div className="flex flex-col gap-3">
          {item.supplies.map((supply, index) => {
            const isActive = index === 0;
            const isNext = index === 1;

            return (
              <div
                key={index}
                className={`rounded-xl border p-4 flex flex-col gap-3 ${
                  isActive ? 'border-brand' : 'border-border'
                }`}
              >
                {/* Шапка партии */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-text-primary text-body-md font-semibold">
                    <Calendar className="h-4 w-4 text-text-secondary" />
                    {supply.date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
                  </div>
                  
                  {isActive && (
                    <span className="badge bg-brand text-white gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      Активная партия
                    </span>
                  )}
                  {isNext && (
                    <span className="badge bg-surface text-text-secondary gap-1">
                      <Clock className="h-3 w-3" />
                      Следующая партия
                    </span>
                  )}
                </div>

                <hr className="border-border/60" />

                {/* Данные партии */}
                <div className="flex flex-col gap-2.5">
                  <div className="flex justify-between items-center text-body-md">
                    <span className="flex items-center gap-2 text-text-secondary">
                      <Package className="h-4 w-4" /> Остаток
                    </span>
                    <span className="font-medium text-text-primary">{supply.count} шт.</span>
                  </div>
                  <div className="flex justify-between items-center text-body-md">
                    <span className="flex items-center gap-2 text-text-secondary">
                      <Coins className="h-4 w-4" /> Закупочная цена
                    </span>
                    <span className="font-medium text-text-primary">{supply.priceBuy} ₽</span>
                  </div>
                  <div className="flex justify-between items-center text-body-md">
                    <span className="flex items-center gap-2 text-text-secondary">
                      <Tag className="h-4 w-4" /> Розничная цена
                    </span>
                    <span className="font-bold text-text-primary">{supply.priceSell} ₽</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ================= Actions ================= */}
      <section className="flex flex-col gap-4 mt-2">
        {/* Главная кнопка */}
        <button className="button button-primary w-full py-3.5 rounded-xl text-button">
          <Pencil className="h-5 w-5" />
          Переоценить товар
        </button>

        {/* Список действий */}
        <div className="flex flex-col divide-y divide-border rounded-xl border border-border bg-background">
          <button className="flex items-center justify-between p-4 text-body-md text-text-primary hover:bg-surface transition-colors">
            <span className="flex items-center gap-3">
              <PlusCircle className="h-5 w-5 text-text-secondary" />
              Добавить поставку
            </span>
            <ChevronRight className="h-5 w-5 text-text-tertiary" />
          </button>
          
          <button className="flex items-center justify-between p-4 text-body-md text-text-primary hover:bg-surface transition-colors">
            <span className="flex items-center gap-3">
              <MinusCircle className="h-5 w-5 text-text-secondary" />
              Списать товар
            </span>
            <ChevronRight className="h-5 w-5 text-text-tertiary" />
          </button>
          
          <button className="flex items-center justify-between p-4 text-body-md text-text-primary hover:bg-surface transition-colors">
            <span className="flex items-center gap-3">
              <History className="h-5 w-5 text-text-secondary" />
              История движения
            </span>
            <ChevronRight className="h-5 w-5 text-text-tertiary" />
          </button>
        </div>
      </section>
    </main>
  );
}