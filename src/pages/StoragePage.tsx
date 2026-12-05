import { ArrowUpAZ, Box, CircleMinus, ListTodo, Plus, Van } from "lucide-react";
import { SearchInput } from "../components/SearchInput";
import { useState } from "react";
import { mockGoods, type GoodsType } from "../type/goods";
import { GoodsItem } from "../components/GoodsItem";
import { useNavigate } from "react-router";
import { AppIconName } from "../components/AppIcon";
import { ActionCard } from "../components/ActionCard";

interface FiltersType {
  type: GoodsType
  name: string
}
export function StoragePage() {
  const navigate = useNavigate();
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
      <AppIconName name='Склад'/>
      {/* <div className="badge badge-completed badge-lg text-text-primary"><Box /> Через приемку добавляются новые поставки </div> */}
      <div className="grid grid-cols-3 gap-3 overflow-hidden">
        <ActionCard
          to="/supplies/new"
          icon={<Van className="h-8 w-8 text-text-primary" strokeWidth={2} />}
          label="Поставки"
          variant="green"
        />
        <ActionCard
          to="/supplies/new"
          icon={<CircleMinus className="h-8 w-8 text-text-primary" strokeWidth={2} />}
          label="Списания"
          variant="beige"
        />
        <ActionCard
          to="/supplies/new"
          icon={<ListTodo className="h-8 w-8 text-text-primary" strokeWidth={2} />}
          label="Инвентаризация"
          variant="green"
        />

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
        <button className="button button-primary p-2 h-10 w-10 justify-self-end" onClick={() => navigate("/addgood")}><Plus /></button>
      </div>
      <div className="flex flex-col gap-3 overflow-y-auto">
        {items.map((item) =>
          <GoodsItem item={item} />
        )}
      </div>
    </div >
  )
}