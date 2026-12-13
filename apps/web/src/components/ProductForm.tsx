import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  CalendarClock,
  Check,
  ClipboardList,
  MoveVertical,
  Palette,
  ScanBox,
  Tag,
} from 'lucide-react';
import {
  CreateProductSchema,
  UpdateProductSchema,
  GOODS_TYPE_LABELS,
  type CreateProductDto,
  type GoodItem,
  type GoodsType,
  type UpdateProductDto,
} from '@flora/shared';
import { SearchableSelect, type Option } from './SearchableSelect';
import { ImageUploader } from './ImageUploader';
import { useDictionaries } from '../hooks/useDictionaries';
import { useInventoryGroups } from '../hooks/useInventories';
import {
  createColor,
  createSize,
} from '../api/dictionaries';
import { createInventoryGroup } from '../api/inventory-groups';

type FieldErrors = Record<string, string>;

const TYPE_OPTIONS: Option[] = [
  { value: 'flowers', label: GOODS_TYPE_LABELS.flowers },
  { value: 'grass', label: GOODS_TYPE_LABELS.grass },
  { value: 'package', label: GOODS_TYPE_LABELS.package },
  { value: 'decor', label: GOODS_TYPE_LABELS.decor },
];

interface ProductFormProps {
  mode: 'create' | 'edit';
  initial?: GoodItem;
  onSave: (dto: CreateProductDto | UpdateProductDto) => Promise<GoodItem>;
  onSuccess: (product: GoodItem) => void;
}

export function ProductForm({
  mode,
  initial,
  onSave,
  onSuccess,
}: ProductFormProps) {
  const queryClient = useQueryClient();
  const { data: dict, isLoading: dictLoading } = useDictionaries();
  const { data: groups = [] } = useInventoryGroups();

  // ---- Основные ----
  const [name, setName] = useState(initial?.name ?? '');
  const [type, setType] = useState<GoodsType | ''>(initial?.type ?? '');
  const [colorId, setColorId] = useState(
    initial?.color?.id?.toString() ?? '',
  );
  const [sizeId, setSizeId] = useState(
    initial?.size?.id?.toString() ?? '',
  );
  const [shelfLifeDays, setShelfLifeDays] = useState(
    initial?.shelfLifeDays?.toString() ?? '',
  );
  const [inventoryGroupId, setInventoryGroupId] = useState(
    initial?.inventoryGroupId?.toString() ?? '',
  );
  const [imageUrl, setImageUrl] = useState<string | null>(
    initial?.imageUrl ?? null,
  );

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const needsFlowerFields = type === 'flowers' || type === 'grass';
  const needsInventoryGroup = needsFlowerFields;

  // Сброс «цветочных» полей при смене типа на package/decor
  useEffect(() => {
    if (type && !needsFlowerFields) {
      setColorId('');
      setSizeId('');
      setShelfLifeDays('');
      setInventoryGroupId('');
    }
  }, [type, needsFlowerFields]);

  // Сброс группы, если выбранная группа не того типа
  useEffect(() => {
    if (!inventoryGroupId || !type) return;
    const current = groups.find((g) => String(g.id) === inventoryGroupId);
    if (current && current.type !== type) {
      setInventoryGroupId('');
    }
  }, [type, inventoryGroupId, groups]);

  // ---- Опции для селектов ----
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

  const inventoryGroupOptions: Option[] = useMemo(
    () =>
      groups
        .filter((g) => g.type === type)
        .map((g) => ({
          value: String(g.id),
          label: g.colorName ? `${g.name}` : g.name,
        })),
    [groups, type],
  );

  // ---- Сабмит ----
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldErrors({});
    setServerError(null);

    const basePayload = {
      name: name.trim(),
      type: type as GoodsType,
      colorId: needsFlowerFields && colorId ? Number(colorId) : null,
      sizeId: needsFlowerFields && sizeId ? Number(sizeId) : null,
      shelfLifeDays:
        needsFlowerFields && shelfLifeDays ? Number(shelfLifeDays) : null,
      imageUrl,
      inventoryGroupId:
        needsInventoryGroup && inventoryGroupId
          ? Number(inventoryGroupId)
          : null,
    };

    const schema =
      mode === 'create' ? CreateProductSchema : UpdateProductSchema;
    const parsed = schema.safeParse(basePayload);

    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors as Record<
        string,
        string[]
      >;
      const mapped: FieldErrors = {};
      for (const [k, v] of Object.entries(flat)) {
        if (v?.[0]) mapped[k] = v[0];
      }
      setFieldErrors(mapped);
      return;
    }

    setSubmitting(true);
    try {
      const product = await onSave(parsed.data);
      await queryClient.invalidateQueries({ queryKey: ['products'] });
      await queryClient.invalidateQueries({
        queryKey: ['product', product.id],
      });
      onSuccess(product);
    } catch (err: any) {
      if (err?.status === 400 && err?.body?.errors) {
        const mapped: FieldErrors = {};
        for (const [k, v] of Object.entries(
          err.body.errors as Record<string, string[]>,
        )) {
          if (Array.isArray(v) && v[0]) mapped[k] = v[0];
        }
        setFieldErrors(mapped);
      } else if (err?.status === 401) {
        setServerError('Сессия истекла. Войдите снова.');
      } else if (err?.status === 403) {
        setServerError('Недостаточно прав для этого действия.');
      } else {
        setServerError(
          err instanceof Error ? err.message : 'Ошибка сохранения',
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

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
      node:
        mode === 'create' ? (
          <SearchableSelect
            options={TYPE_OPTIONS}
            value={type}
            onChange={(v) => setType(v as GoodsType | '')}
            searchable={false}
            placeholder="Выберите категорию"
          />
        ) : (
          <div className="input flex items-center bg-surface text-text-secondary">
            {type ? GOODS_TYPE_LABELS[type as GoodsType] : '—'}
          </div>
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
                  if (err?.status === 409) {
                    const existing = dict?.colors.find(
                      (c) =>
                        c.name.toLowerCase() ===
                        label.trim().toLowerCase(),
                    );
                    if (existing) return String(existing.id);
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
              placeholder={
                dictLoading ? 'Загрузка…' : 'Выберите размер'
              }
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
        {
          key: 'inventoryGroup',
          title: 'Группа инвентаризации',
          icon: ClipboardList,
          node: (
            <SearchableSelect
              options={inventoryGroupOptions}
              value={inventoryGroupId}
              onChange={setInventoryGroupId}
              searchable
              creatable={!!type && (type === 'flowers' || type === 'grass')}
              onCreate={async (label) => {
                try {
                  const created = await createInventoryGroup({
                    name: label.trim(),
                    type: type as 'flowers' | 'grass',
                    colorId: colorId ? Number(colorId) : null,
                  });
                  await queryClient.invalidateQueries({
                    queryKey: ['inventory-groups'],
                  });
                  return String(created.id);
                } catch (err: any) {
                  if (err?.status === 409) {
                    // Уже есть — найти в кэше
                    const all = queryClient.getQueryData<any[]>(['inventory-groups']) ?? [];
                    const existing = all.find(
                      (g) => g.name.toLowerCase() === label.trim().toLowerCase(),
                    );
                    if (existing) return String(existing.id);
                  }
                  throw err;
                }
              }}
              placeholder={
                inventoryGroupOptions.length === 0
                  ? 'Введите название + Enter, чтобы создать'
                  : 'Роза красная, Хризантема белая…'
              }
            />
          ),
          error: fieldErrors.inventoryGroupId,
        },
      ]
      : []),
  ];

  // ---- Универсальный рендер строки ----
  const renderRow = (item: (typeof mainFields)[number]) => {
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
          {item.error && (
            <small className="field-error">{item.error}</small>
          )}
        </div>
      </div>
    );
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      {/* ---- Фото ---- */}
      <div className="frame flex flex-col gap-3 p-4">
        <h2 className="text-heading-2 text-text-primary pt-2">
          Фото товара
        </h2>
        <ImageUploader value={imageUrl} onChange={setImageUrl} />
      </div>

      {/* ---- Основные характеристики ---- */}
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
              <Check />{' '}
              {mode === 'create'
                ? 'Сохранить товар'
                : 'Сохранить изменения'}
            </>
          )}
        </button>
      </div>
    </form>
  );
}