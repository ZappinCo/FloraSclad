// src/pages/AddGoodPage.tsx
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CalendarClock,
  Check,
  MoveVertical,
  Palette,
  ScanBox,
  Tag,
} from 'lucide-react';
import { CreateProductSchema } from '@flora/shared';
import type { CreateProductDto, GoodsType } from '@flora/shared';
import { SearchableSelect, type Option } from '../components/SearchableSelect';
import { BackButton } from '../components/BackButton';
import { useDictionaries } from '../hooks/useDictionaries';
import { createProduct } from '../api/products';
import {
  createColor,
  createSize,
} from '../api/dictionaries';
import { ImageUploader } from '../components/ImageUploader';

type FieldErrors = Record<string, string>;

const TYPE_OPTIONS: Option[] = [
  { value: 'flowers', label: 'Цветы' },
  { value: 'grass', label: 'Зелень' },
  { value: 'package', label: 'Упаковка' },
  { value: 'decor', label: 'Декор' },
];

export function AddGoodPage() {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: dict, isLoading: dictLoading } = useDictionaries();

  // ---- Основные характеристики ----
  const [name, setName] = useState('');
  const [type, setType] = useState<GoodsType | ''>('');
  const [colorId, setColorId] = useState('');
  const [sizeId, setSizeId] = useState('');
  const [shelfLifeDays, setShelfLifeDays] = useState('');


  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);

  // Цвет/размер/срок имеют смысл только для цветов и зелени
  const needsFlowerFields = type === 'flowers' || type === 'grass';

  // Если переключили тип на package/decor — сбрасываем «цветочные» поля
  useEffect(() => {
    if (type && !needsFlowerFields) {
      setColorId('');
      setSizeId('');
      setShelfLifeDays('');
    }
  }, [type, needsFlowerFields]);

  // ---- Опции для селектов из справочников ----
  const colorOptions: Option[] = useMemo(
    () =>
      (dict?.colors ?? []).map((c) => ({
        value: String(c.id),
        label: c.name,
      })),
    [dict],
  );

  const sizeOptions: Option[] = useMemo(
    () =>
      (dict?.sizes ?? []).map((s) => ({
        value: String(s.id),
        label: `${s.lengthCm} см`,
      })),
    [dict],
  );


  // ---- Мутация создания товара ----
  const mutation = useMutation({
    mutationFn: createProduct,
    onSuccess: (product) => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      navigate(`/storage?created=${product.id}`);
    },
    onError: (err: Error & { status?: number; body?: any }) => {
      setFieldErrors({});
      setServerError(null);

      // 400 от ZodValidationPipe — раскладываем по полям
      if (err.status === 400 && err.body?.errors) {
        const mapped: FieldErrors = {};
        for (const [k, v] of Object.entries(
          err.body.errors as Record<string, string[]>,
        )) {
          if (Array.isArray(v) && v[0]) mapped[k] = v[0];
        }
        setFieldErrors(mapped);
        return;
      }
      if (err.status === 401) {
        setServerError('Сессия истекла. Войдите снова.');
        return;
      }
      if (err.status === 403) {
        setServerError('Недостаточно прав для создания товара.');
        return;
      }
      setServerError(err.message);
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldErrors({});
    setServerError(null);

    const payload: CreateProductDto = {
      name: name.trim(),
      type: type as GoodsType,
      colorId: needsFlowerFields && colorId ? Number(colorId) : null,
      sizeId: needsFlowerFields && sizeId ? Number(sizeId) : null,
      imageUrl,
      shelfLifeDays:
        needsFlowerFields && shelfLifeDays ? Number(shelfLifeDays) : null,
    };

    const parsed = CreateProductSchema.safeParse(payload);
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors as Record<string, string[]>;
      const mapped: FieldErrors = {};
      for (const [k, v] of Object.entries(flat)) {
        if (v?.[0]) mapped[k] = v[0];
      }
      setFieldErrors(mapped);
      return;
    }

    mutation.mutate(parsed.data);
  }

  const submitting = mutation.isPending;

  // ---- Поля основной секции ----
  const mainFields = [
    {
      key: 'name',
      title: 'Название товара',
      icon: Tag,
      node: (
        <input
          className={`input ${fieldErrors.name ? 'input-error' : ''}`}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Например, Роза Mondial"
          disabled={submitting}
        />
      ),
      error: fieldErrors.name,
    },
    {
      key: 'type',
      title: 'Категория',
      icon: ScanBox,
      node: (
        <SearchableSelect
          options={TYPE_OPTIONS}
          value={type}
          onChange={(v) => setType(v as GoodsType | '')}
          searchable={false}
          placeholder="Выберите категорию"
        />
      ),
      error: fieldErrors.type,
    },
    ...(needsFlowerFields
      ? [
        {
          key: 'color',
          title: 'Цвет',
          icon: Palette,
          node: (
            <SearchableSelect
              options={colorOptions}
              value={colorId}
              onChange={setColorId}
              searchable
              creatable
              onCreate={async (label) => {
                try {
                  const created = await createColor(label);
                  await queryClient.invalidateQueries({
                    queryKey: ['dictionaries'],
                  });
                  return String(created.id);
                } catch (err: any) {
                  // 409 — такой цвет уже есть. Найдём его в справочнике.
                  if (err?.status === 409) {
                    const existing = dict?.colors.find(
                      (c) =>
                        c.name.toLowerCase() === label.trim().toLowerCase(),
                    );
                    if (existing) return String(existing.id);
                    await queryClient.invalidateQueries({
                      queryKey: ['dictionaries'],
                    });
                    throw new Error(
                      'Цвет уже существует — выберите из списка',
                    );
                  }
                  throw err;
                }
              }}
              placeholder={dictLoading ? 'Загрузка…' : 'Выберите цвет'}
            />
          ),
          error: fieldErrors.colorId,
        },
        {
          key: 'size',
          title: 'Длина / размер',
          icon: MoveVertical,
          node: (
            <SearchableSelect
              options={sizeOptions}
              value={sizeId}
              onChange={setSizeId}
              searchable
              creatable
              onCreate={async (label) => {
                const num = parseInt(label.replace(/[^\d]/g, ''), 10);
                if (!num || num <= 0 || num > 500) {
                  throw new Error('Введите длину в см (например, 60)');
                }
                try {
                  const created = await createSize(num);
                  await queryClient.invalidateQueries({
                    queryKey: ['dictionaries'],
                  });
                  return String(created.id);
                } catch (err: any) {
                  if (err?.status === 409) {
                    const existing = dict?.sizes.find(
                      (s) => s.lengthCm === num,
                    );
                    if (existing) return String(existing.id);
                  }
                  throw err;
                }
              }}
              placeholder={dictLoading ? 'Загрузка…' : 'Выберите размер'}
            />
          ),
          error: fieldErrors.sizeId,
        },
        {
          key: 'shelfLifeDays',
          title: 'Срок хранения, дней',
          icon: CalendarClock,
          node: (
            <input
              className={`input ${fieldErrors.shelfLifeDays ? 'input-error' : ''}`}
              type="number"
              min={1}
              max={365}
              value={shelfLifeDays}
              onChange={(e) => setShelfLifeDays(e.target.value)}
              placeholder="Например, 7 — по умолчанию для новых партий"
              disabled={submitting}
            />
          ),
          error: fieldErrors.shelfLifeDays,
        },
      ]
      : []),
  ];


  // ---- Универсальный рендер строки ----
  const renderRow = (item: {
    key: string;
    title: string;
    icon: React.ComponentType<{ className?: string }>;
    node: React.ReactNode;
    error?: string;
  }) => {
    const Icon = item.icon;
    return (
      <div
        key={item.key}
        className="grid grid-cols-[40px_100px_1fr] items-center gap-2 py-3 border-b border-border last:border-0"
      >
        <Icon className="h-6 w-6 text-brand" />
        <div className="text-body-md font-medium text-text-primary">
          {item.title}
        </div>
        <div className="flex flex-col gap-1">
          {item.node}
          {item.error && <small className="field-error">{item.error}</small>}
        </div>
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
        {/* Картинка */}
        <div className="frame flex flex-col">
          <h2 className="text-heading-2 text-text-primary mb-3">Фото товара</h2>
          <ImageUploader  value={imageUrl} onChange={setImageUrl} />
        </div>
        {/* Основные характеристики */}
        <div className="frame flex flex-col">
          {mainFields.map(renderRow)}
        </div>

        {serverError && (
          <div className="rounded-xl bg-cancelled-bg px-4 py-3 text-body-md text-cancelled-text">
            {serverError}
          </div>
        )}

        <div className="pt-4 flex justify-end">
          <button
            type="submit"
            className="button button-primary"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <span className="button-loader" /> Сохранение…
              </>
            ) : (
              <>
                <Check /> Сохранить товар
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}