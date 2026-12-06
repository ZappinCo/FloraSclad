// src/components/GoodsItem.tsx
import { ChevronRight, Image as ImageIcon, Tag } from 'lucide-react';
import { useNavigate } from 'react-router';
import { GOODS_TYPE_LABELS, type GoodItem, type Supply } from '@flora/shared';

export function GoodsItem({ item }: { item: GoodItem }) {
  const navigate = useNavigate();

  // Общий остаток — уже посчитан на бэке
  const totalCount = item.totalQuantity;

  // Активная партия = последняя непустая (самая свежая из тех, что ещё в наличии).
  // Если все пустые — просто последняя по дате поступления.
  const activeSupply: Supply | undefined =
    [...item.supplies].reverse().find((s) => s.quantityCurrent > 0) ??
    item.supplies[item.supplies.length - 1];

  const currentPrice = activeSupply?.priceSell ?? 0;
  const hasPrice = currentPrice > 0;

  const isLowStock = totalCount > 0 && totalCount <= 5;
  const isOutOfStock = totalCount === 0;

  return (
    <div
      className="frame-no-divide w-full grid grid-cols-[1fr_20px] cursor-pointer p-3"
      onClick={() => navigate(`/detailgood/${item.id}`)}
    >
      <div className="flex justify-between gap-3">
        {/* Левая часть: картинка + название + характеристики */}
        <div className="flex gap-3 min-w-0">
          {/* Картинка */}
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-surface">
            {item.imageUrl ? (
              <img
                src={item.imageUrl}
                alt={item.name}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-text-tertiary">
                <ImageIcon className="h-6 w-6" />
              </div>
            )}
          </div>

          {/* Название + бейджи */}
          <div className="flex flex-col gap-2 items-start min-w-0">
            <h3 className="text-button flex items-center truncate max-w-full">
              {item.name}
            </h3>

            <div className="flex flex-wrap items-center gap-2">
              <span className="badge badge-neutral gap-1">
                <Tag className="h-3 w-3" />
                {GOODS_TYPE_LABELS[item.type]}
              </span>

              {item.color && (
                <span className="text-body-md text-text-secondary">
                  {item.color.name}
                </span>
              )}

              {item.size && (
                <span className="text-body-md text-text-secondary">
                  {item.size.lengthCm} см
                </span>
              )}
            </div>

            {item.supplies.length > 1 && (
              <div className="badge badge-completed badge-lg">
                {`Поставок: ${item.supplies.length}`}
              </div>
            )}
          </div>
        </div>

        {/* Правая часть: цена + остаток */}
        <div className="flex flex-col gap-2 justify-start items-end shrink-0">
          <div className="text-heading-2 text-brand whitespace-nowrap">
            {hasPrice ? (
              <>
                {currentPrice} <span className="text-sm">₽</span>
              </>
            ) : (
              <span className="text-heading-3 text-text-tertiary">— ₽</span>
            )}
          </div>

          {isOutOfStock ? (
            <span className="badge badge-cancelled badge-lg">Нет</span>
          ) : (
            <span
              className={`badge badge-lg badge-${isLowStock ? 'assembled' : 'completed'}`}
            >
              {totalCount} шт.
            </span>
          )}
        </div>
      </div>

      {/* Стрелка перехода */}
      <div className="flex flex-col justify-center">
        <ChevronRight />
      </div>
    </div>
  );
}