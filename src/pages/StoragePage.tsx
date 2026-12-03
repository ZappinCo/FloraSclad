import { ArrowUpAZ, Box, CircleMinus, ListTodo, Plus, Van } from "lucide-react";
import { SearchInput } from "../components/SearchInput";
import { useState } from "react";
import { mockGoods, type GoodsType } from "../type/goods";
import { GoodsItem } from "../components/GoodsItem";

interface FiltersType {
  type: GoodsType
  name: string
}
export function StoragePage() {
  const items = mockGoods;
  const [query, setQuery] = useState('');
  const [checked, setChecked] = useState<GoodsType>("all")
  const filters: FiltersType[] = [

    { type: "all", name: "Все" },
    { type: "flowers", name: "Цветы" },
    { type: "grass", name: "Зелень" },
    { type: "package", name: "Упаковка" },
    { type: "decor", name: "Декор" },

  ]
  return (
    <div className="flex flex-col p-5 gap-3">
      <div className="flex justify-between">
        <h1 className="text-heading-1">Склад</h1>
      </div>
      {/* <div className="badge badge-completed badge-lg text-text-primary"><Box /> Через приемку добавляются новые поставки </div> */}
      <div className="grid grid-cols-3 gap-3 overflow-hidden">
        <div className="button button-secondary flex flex-col text-text-primary text-sm"><Van />Поставки</div>
        <div className="button button-secondary flex flex-col text-text-primary text-sm"><CircleMinus />Списания</div>
        <div className="button button-secondary flex flex-col text-text-primary text-sm"><ListTodo />Инвентаризация</div>
      </div>
      <SearchInput
        value={query}
        onChange={setQuery}
        placeholder="Поиск по продуктам..."
      />
      <div className="flex justify-around gap-1 overflow-x-auto">
        {filters.map((value) =>
          <button className={`button button-sm button-${checked == value.type ? "primary" : "secondary"}`}
            onClick={() => {
              setChecked(value.type);
            }}>
            {value.name}
          </button>
        )}
      </div>
      <div className="grid grid-cols-[1fr_155px_50px]">
        <h2 className="text-heading-2 flex items-center">{`Товары (${items.length})`}</h2>

        <button className="button button-ghost p-2">По названию <ArrowUpAZ /></button>
        <button className="button button-primary p-2 h-10 w-10 justify-self-end"><Plus /></button>
      </div>
      <div className="flex flex-col gap-3 overflow-y-auto">
        {items.map((item) =>
          <GoodsItem item={item} />
        )}
      </div>
    </div >
  )
}