import { ChevronRight } from "lucide-react";
import type { GoodFlower, GoodItem } from "../type/goods";
import { useNavigate } from "react-router";

export function GoodsItem({ item }: { item: GoodItem | GoodFlower }) {
  const navigate = useNavigate();
  const totalCount = item.supplies.reduce((acc, s) => acc + s.count, 0);
  const lastSupply = item.supplies[item.supplies.length - 1];
  const currentPrice = lastSupply ? lastSupply.priceSell : 0;

  const isLowStock = totalCount > 0 && totalCount <= 5;
  const isOutOfStock = totalCount === 0;

  return (
    <div className="frame w-full grid grid-cols-[1fr_20px]" onClick={() => navigate("/detailgood")}>
      <div className="flex justify-between">
        <div className="flex flex-col gap-2 items-start">
          <h3 className="text-button flex items-center">{item.name}</h3>
          <div className="flex gap-2">
            {item.color && <div className="text-body-md">{item.color}</div>}
            {item.length && <div className="text-body-md">{item.length} см</div>}
          </div>
          {item.supplies.length > 1 && <div className="badge badge-completed badge-lg">{`Поставок: ${item.supplies.length}`}</div>}
        </div>
        <div className="flex flex-col gap-2 justify-start items-end">
          <div className="text-heading-2 text-brand">
            {currentPrice} <span className="text-sm">₽</span>
          </div>
          {isOutOfStock ?
            <span className="badge badge-cancelled badge-lg">Нет</span>
            :
            <span className={`badge  badge-lg badge-${isLowStock ? "assembled" : "completed"}`}>{totalCount} шт.</span>
          }
        </div>
      </div >
      <div className="flex flex-col justify-center">
        <ChevronRight />
      </div>
    </div >
  )
}