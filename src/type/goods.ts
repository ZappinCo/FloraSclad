export type GoodsType = "all" | "flowers" | "package" | "grass" | "decor"

export interface GoodItem {
  type: GoodsType
  name: string
  supplies: GoodSupply[]
}

export interface GoodFlower extends GoodItem {
  color: string
  length?: number
}

export interface GoodSupply {
  date: Date
  count: number
  priceBye: number
  priceSell: number
}

export const mockGoods: (GoodItem | GoodFlower)[] = [
  {
    type: 'flowers',
    name: 'Роза Mondial',
    color: 'Белый',
    length: 60,
    supplies: [
      { date: new Date('2023-11-20'), count: 0, priceBye: 150, priceSell: 250 }, // старая поставка (распродана)
      { date: new Date('2023-11-28'), count: 45, priceBye: 160, priceSell: 250 } // текущая
    ],
  },
  {
    type: 'grass',
    name: 'Эустома',
    color: 'Розовый',
    length: 70,
    supplies: [
      { date: new Date('2023-11-29'), count: 3, priceBye: 120, priceSell: 350 } // мало на складе
    ],
  },
  {
    type: 'package',
    name: 'Крафт-бумага матовая',
    supplies: [
      { date: new Date('2023-11-15'), count: 12, priceBye: 500, priceSell: 800 }
    ],
  },
  {
    type: 'decor',
    name: 'Лента атласная 2см',
    supplies: [
      { date: new Date('2023-11-10'), count: 5, priceBye: 100, priceSell: 200 }
    ],
  },
];