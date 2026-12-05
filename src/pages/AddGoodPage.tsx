// src/pages/AddGoodPage.tsx
import { useEffect, useState } from 'react';
import { BanknoteArrowDown, BanknoteArrowUp, Calculator, Check, MoveVertical, Palette, ScanBox, Tag } from 'lucide-react';
import { SearchableSelect, type Option } from '../components/SearchableSelect';
import { BackButton } from '../components/BackButton';

export function AddGoodPage() {
  // 1. Состояние для значений полей (Основные)
  const [name, setName] = useState('');
  const [type, setType] = useState('');
  const [color, setColor] = useState('');
  const [size, setSize] = useState('');

  // 1.1 Состояние для значений полей (Цены)
  const [priceBuy, setPriceBuy] = useState('');
  const [coefficient, setCoefficient] = useState('');
  const [priceSell, setPriceSell] = useState('');

  useEffect(() => {
    setPriceSell(String(+coefficient * +priceBuy))
  }, [priceBuy, coefficient])

  // 2. Состояние для списков опций
  const [typeOptions] = useState<Option[]>([
    { value: 'flowers', label: 'Цветы' },
    { value: 'package', label: 'Упаковка' },
    { value: 'grass', label: 'Зелень' },
    { value: 'decor', label: 'Декор' },
  ]);

  const [colorOptions, setColorOptions] = useState<Option[]>([
    { value: 'Белый', label: 'Белый' },
    { value: 'Розовый', label: 'Розовый' },
    { value: 'Красный', label: 'Красный' },
    { value: 'Микс', label: 'Микс' },
  ]);

  const [sizeOptions, setSizeOptions] = useState<Option[]>([
    { value: '40 см', label: '40 см' },
    { value: '50 см', label: '50 см' },
    { value: '60 см', label: '60 см' },
    { value: '70 см', label: '70 см' },
  ]);

  // Изменили название переменной (была опечатка с русской С) и добавили пару вариантов
  const [coefficientOptions, setCoefficientOptions] = useState<Option[]>([
    { value: '1.2', label: '1.2' },
    { value: '1.5', label: '1.5' },
    { value: '2.0', label: '2.0' },
    { value: '3.2', label: '3.2' },
  ]);

  // 3. Обработчики создания новых опций (creatable)
  const handleCreateColor = (newLabel: string) => {
    const newValue = newLabel.toLowerCase().replace(/\s+/g, '-');
    setColorOptions((prev) => [...prev, { value: newValue, label: newLabel }]);
    return newValue;
  };

  const handleCreateSize = (newLabel: string) => {
    const newValue = newLabel.toLowerCase().replace(/\s+/g, '-');
    setSizeOptions((prev) => [...prev, { value: newValue, label: newLabel }]);
    return newValue;
  };

  const handleCreateCoefficient = (newLabel: string) => {
    const newValue = newLabel.replace(',', '.'); // На всякий случай меняем запятую на точку
    setCoefficientOptions((prev) => [...prev, { value: newValue, label: newLabel }]);
    return newValue;
  };

  // 4. Конфигурация полей (Основные)
  const fields = [
    {
      value: name,
      name: 'name',
      title: 'Название товара',
      icon: Tag,
      type: 'text',
      setValue: setName,
    },
    {
      value: type,
      name: 'type',
      title: 'Категория',
      icon: ScanBox,
      type: 'select',
      options: typeOptions,
      creatable: false,
      setValue: setType,
    },
    {
      value: color,
      name: 'color',
      title: 'Цвет',
      icon: Palette,
      type: 'select',
      options: colorOptions,
      creatable: true,
      createFunction: handleCreateColor,
      setValue: setColor,
    },
    {
      value: size,
      name: 'size',
      title: 'Длина / размер',
      icon: MoveVertical,
      type: 'select',
      options: sizeOptions,
      creatable: true,
      createFunction: handleCreateSize,
      setValue: setSize,
    },
  ];

  // 4.1 Конфигурация полей (Цены)
  const fieldsPrice = [
    {
      value: priceBuy,
      name: 'priceBuy',
      title: 'Закупочная цена',
      icon: BanknoteArrowDown,
      type: 'text',
      setValue: setPriceBuy,
    },
    {
      value: coefficient,
      name: 'coefficient',
      title: 'Коэффициент наценки',
      icon: Calculator,
      type: 'select',
      options: coefficientOptions,
      creatable: true,
      createFunction: handleCreateCoefficient,
      setValue: setCoefficient,
    },
    {
      value: priceSell,
      name: 'priceSell',
      title: 'Цена продажи',
      icon: BanknoteArrowUp,
      type: 'text',
      setValue: setPriceSell,
    },
  ];

  // 5. Сохранение формы
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = { name, type, color, size, priceBuy, coefficient, priceSell };
    console.log('Данные нового товара:', formData);
    alert(`Товар "${name}" готов к сохранению!\nДанные в консоли.`);
  };

  // 6. Универсальный рендер строки формы
  const createItem = (item: any) => {
    const Icon = item.icon;
    return (
      <div
        key={item.name}
        className="grid grid-cols-[40px_100px_1fr] items-center gap-2 py-3 border-b border-border last:border-0"
      >
        <Icon className="h-6 w-6 text-brand" />
        <div className="text-body-md font-medium text-text-primary">
          {item.title}
        </div>

        {item.type === 'text' ? (
          <input
            className="input"
            type="text"
            value={item.value}
            onChange={(e) => item.setValue(e.target.value)}
            // Динамический плейсхолдер в зависимости от названия поля
            placeholder={`Введите ${item.title.toLowerCase()}...`}
          />
        ) : item.type === 'select' ? (
          <SearchableSelect
            options={item.options || []}
            value={item.value}
            onChange={(val) => item.setValue(val)}
            searchable={true}
            creatable={item.creatable}
            onCreate={item.createFunction}
            placeholder={`Выберите ${item.title.toLowerCase()}...`}
          />
        ) : null}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-3xl p-6">
      <header className="mb-8 flex flex-row gap-4 items-start">
        <BackButton />
        <div>
          <h1 className="text-heading-1 text-brand">Новый товар</h1>
          <p className="text-body-md text-text-secondary mt-1">
            Добавьте новый товар для склада
          </p>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        {/* Основные характеристики */}
        <div className="frame flex flex-col">
          {fields.map((item) => createItem(item))}
        </div>

        {/* Цены */}
        <div className="frame flex flex-col">
          <h2 className="text-heading-2 text-text-primary mb-2">Цены по умолчанию</h2>
          {fieldsPrice.map((item) => createItem(item))}
        </div>

        <div className="pt-4 flex justify-end">
          <button type="submit" className="button button-primary">
            <Check />
            Сохранить товар
          </button>
        </div>
      </form>
    </div>
  );
}