// src/pages/AddGoodPage.tsx
import { useState } from 'react';
import { Tag } from 'lucide-react';
import { SearchableSelect, type Option } from '../components/SearchableSelect';

export function AddGoodPage() {
  // 1. Состояние для значений полей
  const [name, setName] = useState('');
  const [type, setType] = useState('');
  const [color, setColor] = useState('');
  const [size, setSize] = useState('');

  // 2. Состояние для списков опций (чтобы можно было добавлять новые)
  const [typeOptions, setTypeOptions] = useState<Option[]>([
    { value: 'flowers', label: 'Цветы' },
    { value: 'package', label: 'Упаковка' },
    { value: 'grass', label: 'Зелень' },
    { value: 'decor', label: 'Декор' },
  ]);

  const [colorOptions, setColorOptions] = useState<Option[]>([
    { value: 'white', label: 'Белый' },
    { value: 'pink', label: 'Розовый' },
    { value: 'red', label: 'Красный' },
    { value: 'mix', label: 'Микс' },
  ]);

  const [sizeOptions, setSizeOptions] = useState<Option[]>([
    { value: '40', label: '40 см' },
    { value: '50', label: '50 см' },
    { value: '60', label: '60 см' },
    { value: '70', label: '70 см' },
  ]);

  // 3. Конфигурация полей формы
  const fields = [
    {
      name: 'name',
      title: 'Название товара',
      icon: Tag,
      type: 'text',
    },
    {
      name: 'type',
      title: 'Категория',
      icon: Tag,
      type: 'select',
      options: typeOptions,
      creatable: false, // Категории лучше не создавать на лету
    },
    {
      name: 'color',
      title: 'Цвет',
      icon: Tag,
      type: 'select',
      options: colorOptions,
      creatable: true, // Разрешаем добавлять новые цвета
    },
    {
      name: 'size',
      title: 'Длина / размер',
      icon: Tag,
      type: 'select',
      options: sizeOptions,
      creatable: true, // Разрешаем добавлять новые размеры
    },
  ];

  // 4. Универсальный обработчик изменения значений
  const handleValueChange = (fieldName: string, value: string) => {
    switch (fieldName) {
      case 'name': setName(value); break;
      case 'type': setType(value); break;
      case 'color': setColor(value); break;
      case 'size': setSize(value); break;
    }
  };

  // 5. Получение текущего значения поля
  const getValue = (fieldName: string) => {
    switch (fieldName) {
      case 'name': return name;
      case 'type': return type;
      case 'color': return color;
      case 'size': return size;
      default: return '';
    }
  };

  // 6. Обработчики создания новых опций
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

  // 7. Сохранение формы
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Данные нового товара:', { name, type, color, size });
    alert(`Товар "${name}" готов к сохранению!\nДанные в консоли.`);
  };

  return (
    <div className="mx-auto max-w-3xl p-6">
      <header className="mb-8">
        <h1 className="text-heading-1 text-text-primary">Новый товар</h1>
        <p className="text-body-md text-text-secondary mt-1">
          Добавьте новый товар для склада
        </p>
      </header>

      <form onSubmit={handleSubmit} className="frame space-y-2">
        {fields.map((item) => {
          const Icon = item.icon;
          const value = getValue(item.name);

          return (
            <div
              key={item.name}
              className="grid grid-cols-[40px_140px_1fr] items-center gap-4 py-3 border-b border-border last:border-0"
            >
              <Icon className="h-6 w-6 text-text-secondary" />

              <div className="text-body-md font-medium text-text-primary">
                {item.title}
              </div>

              {item.type === 'text' ? (
                <input
                  className="input"
                  type="text"
                  value={value}
                  onChange={(e) => handleValueChange(item.name, e.target.value)}
                  placeholder="Введите название..."
                />
              ) : item.type === 'select' ? (
                <SearchableSelect
                  options={item.options || []}
                  value={value}
                  onChange={(val) => handleValueChange(item.name, val)}
                  searchable={true}
                  creatable={item.creatable}
                  onCreate={
                    item.name === 'color'
                      ? handleCreateColor
                      : item.name === 'size'
                        ? handleCreateSize
                        : undefined
                  }
                  placeholder={`Выберите ${item.title.toLowerCase()}...`}
                />
              ) : null}
            </div>
          );
        })}

        <div className="pt-6 flex justify-end">
          <button type="submit" className="button button-primary">
            Сохранить товар
          </button>
        </div>
      </form>
    </div>
  );
}