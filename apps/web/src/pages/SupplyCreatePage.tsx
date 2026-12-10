import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Plus, Trash2, Truck, X } from 'lucide-react';
import type {
  CreateSupplyDocumentDto,
  SupplyItemInput,
} from '@flora/shared';
import { BackButton } from '../components/BackButton';
import { SearchableSelect, type Option } from '../components/SearchableSelect';
import { fetchProducts } from '../api/products';
import { createSupply } from '../api/supplies';
import { createCoefficient } from '../api/dictionaries';
import { useDictionaries } from '../hooks/useDictionaries';

interface ItemRow {
  key: string;
  productId: string;
  quantity: string;
  basePriceBuy: string;
  coefficient: string;
  expiryDate: string;
}

function emptyRow(productId = ''): ItemRow {
  return {
    key: crypto.randomUUID(),
    productId,
    quantity: '1',
    basePriceBuy: '',
    coefficient: '',
    expiryDate: '',
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Цена продажи: (себестоимость × коэффициент), округление до 10 ₽ вверх */
function calcPriceSell(
  basePriceBuy: number,
  deliveryPerUnit: number,
  coefficient: number,
): number {
  if (!coefficient || coefficient <= 0) return 0;
  const cost = basePriceBuy + deliveryPerUnit;
  return Math.ceil((cost * coefficient) / 10) * 10;
}

export function SupplyCreatePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const prefilledProductId = searchParams.get('productId') ?? '';

  const { data: products = [], isLoading: productsLoading } = useQuery({
    queryKey: ['products', 'all', ''],
    queryFn: () => fetchProducts({ type: 'all' }),
    staleTime: 60_000,
  });

  const { data: dict, isLoading: dictLoading } = useDictionaries();

  const [supplier, setSupplier] = useState('');
  const [note, setNote] = useState('');
  const [deliveryCost, setDeliveryCost] = useState('');
  const [items, setItems] = useState<ItemRow[]>([
    emptyRow(prefilledProductId),
  ]);

  const [error, setError] = useState<string | null>(null);

  const productOptions: Option[] = useMemo(
    () =>
      products.map((p) => {
        const parts = [p.name];
        if (p.color) parts.push(p.color.name);
        if (p.size) parts.push(`${p.size.lengthCm} см`);
        return { value: String(p.id), label: parts.join(' • ') };
      }),
    [products],
  );

  // Опции коэффициентов из справочника (value = числовое значение)
  const coefficientOptions: Option[] = useMemo(
    () =>
      (dict?.coefficients ?? []).map((c) => ({
        value: String(c.value),
        label: String(c.value),
      })),
    [dict],
  );

  // Автоподстановка коэффициента из последней партии товара
  function defaultCoefficientFor(productId: string): string | null {
    const product = products.find((p) => String(p.id) === productId);
    if (!product || product.supplies.length === 0) return null;
    const last = product.supplies[product.supplies.length - 1];
    return last.coefficient != null ? String(last.coefficient) : null;
  }

  // ---- Расчёты в реальном времени ----

  const parsedItems = items.map((row) => ({
    quantity: parseInt(row.quantity, 10) || 0,
    basePriceBuy: parseFloat(row.basePriceBuy) || 0,
  }));

  const totalItemsCost = parsedItems.reduce(
    (sum, i) => sum + i.quantity * i.basePriceBuy,
    0,
  );
  const delivery = parseFloat(deliveryCost) || 0;

  function deliveryForRow(index: number): { perUnit: number; share: number } {
    const i = parsedItems[index];
    if (!i || totalItemsCost === 0 || delivery === 0) {
      return { perUnit: 0, share: 0 };
    }
    const share = (delivery * (i.quantity * i.basePriceBuy)) / totalItemsCost;
    const perUnit = i.quantity > 0 ? share / i.quantity : 0;
    return { perUnit: round2(perUnit), share: round2(share) };
  }

  const totalCost = totalItemsCost + delivery;

  // ---- Действия ----

  function updateItem(key: string, patch: Partial<ItemRow>) {
    setItems((prev) =>
      prev.map((r) => (r.key === key ? { ...r, ...patch } : r)),
    );
  }

  function selectProduct(key: string, productId: string) {
    const auto = defaultCoefficientFor(productId);
    updateItem(key, {
      productId,
      ...(auto ? { coefficient: auto } : {}),
    });
  }

  function removeItem(key: string) {
    setItems((prev) =>
      prev.length === 1 ? prev : prev.filter((r) => r.key !== key),
    );
  }

  function addItem() {
    setItems((prev) => [...prev, emptyRow()]);
  }

  const mutation = useMutation({
    mutationFn: (dto: CreateSupplyDocumentDto) => createSupply(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supplies'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product'] });
      navigate('/supplies');
    },
    onError: (err: Error) =>
      setError(err.message || 'Не удалось создать поставку'),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const payloadItems: SupplyItemInput[] = [];

    for (let index = 0; index < items.length; index++) {
      const row = items[index];
      const productId = Number(row.productId);
      const quantity = parseInt(row.quantity, 10);
      const basePriceBuy = parseFloat(row.basePriceBuy);
      const coefficient = parseFloat(row.coefficient);

      if (!row.productId && !row.basePriceBuy) continue;

      if (!productId || productId <= 0) {
        setError('Выберите товар во всех заполненных позициях');
        return;
      }
      if (!quantity || quantity <= 0) {
        setError('Количество должно быть положительным');
        return;
      }
      if (isNaN(basePriceBuy) || basePriceBuy < 0) {
        setError('Закупочная цена должна быть числом ≥ 0');
        return;
      }
      if (isNaN(coefficient) || coefficient <= 0) {
        setError('Выберите коэффициент наценки');
        return;
      }

      const { perUnit } = deliveryForRow(index);
      const priceSell = calcPriceSell(basePriceBuy, perUnit, coefficient);

      payloadItems.push({
        productId,
        quantity,
        basePriceBuy,
        priceSell,
        coefficient,
        expiryDate: row.expiryDate || null,
      });
    }

    if (payloadItems.length === 0) {
      setError('Добавьте хотя бы один товар');
      return;
    }

    mutation.mutate({
      deliveryCost: delivery,
      supplier: supplier.trim() || undefined,
      note: note.trim() || undefined,
      items: payloadItems,
    });
  }

  const submitting = mutation.isPending;

  return (
    <div className="mx-auto max-w-3xl p-5 pb-24">
      <header className="mb-6 flex items-center gap-3">
        <BackButton />
        <div>
          <h1 className="text-heading-1 text-brand">Новая поставка</h1>
          <p className="text-body-md text-text-secondary mt-1">
            Приёмка товара на склад
          </p>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {/* ---- Общие данные ---- */}
        <div className="frame flex flex-col gap-3 p-4">
          <h2 className="text-heading-3 text-text-primary">Поставка</h2>

          <label className="field">
            <span className="field-label">Поставщик</span>
            <input
              className="input"
              type="text"
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              placeholder="Необязательно"
              disabled={submitting}
            />
          </label>

          <label className="field">
            <span className="field-label">Стоимость доставки, ₽</span>
            <input
              className="input"
              type="number"
              min={0}
              step="0.01"
              value={deliveryCost}
              onChange={(e) => setDeliveryCost(e.target.value)}
              placeholder="0"
              disabled={submitting}
            />
            <small className="field-hint">
              Распределится по позициям пропорционально их стоимости
            </small>
          </label>

          <label className="field">
            <span className="field-label">Заметка</span>
            <input
              className="input"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Необязательно"
              disabled={submitting}
            />
          </label>
        </div>

        {/* ---- Позиции ---- */}
        <div className="flex flex-col gap-3">
          <h2 className="text-heading-3 text-text-primary">
            Товары ({items.length})
          </h2>

          {items.map((row, index) => {
            const { perUnit, share } = deliveryForRow(index);
            const base = parseFloat(row.basePriceBuy) || 0;
            const coef = parseFloat(row.coefficient) || 0;
            const finalCost = round2(base + perUnit);
            const priceSell = calcPriceSell(base, perUnit, coef);

            return (
              <div
                key={row.key}
                className="rounded-xl border border-border bg-background p-4 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-body-sm text-text-secondary">
                    Позиция {index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem(row.key)}
                    className="rounded-lg p-1.5 text-text-tertiary hover:bg-cancelled-bg hover:text-cancelled-text transition-colors disabled:opacity-40"
                    disabled={submitting || items.length === 1}
                    aria-label="Удалить позицию"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <label className="field">
                  <span className="field-label">Товар</span>
                  <SearchableSelect
                    options={productOptions}
                    value={row.productId}
                    onChange={(v) => selectProduct(row.key, v)}
                    searchable
                    placeholder={
                      productsLoading ? 'Загрузка…' : 'Выберите товар'
                    }
                  />
                </label>

                <div className="grid grid-cols-3 gap-3">
                  <label className="field">
                    <span className="field-label">Кол-во</span>
                    <input
                      className="input"
                      type="number"
                      min={1}
                      step="1"
                      value={row.quantity}
                      onChange={(e) =>
                        updateItem(row.key, { quantity: e.target.value })
                      }
                      disabled={submitting}
                    />
                  </label>

                  <label className="field">
                    <span className="field-label">Закупка / шт</span>
                    <input
                      className="input"
                      type="number"
                      min={0}
                      step="0.01"
                      value={row.basePriceBuy}
                      onChange={(e) =>
                        updateItem(row.key, {
                          basePriceBuy: e.target.value,
                        })
                      }
                      placeholder="0"
                      disabled={submitting}
                    />
                  </label>

                  <div className="field">
                    <span className="field-label">Коэф. наценки</span>
                    <SearchableSelect
                      options={coefficientOptions}
                      value={row.coefficient}
                      onChange={(v) =>
                        updateItem(row.key, { coefficient: v })
                      }
                      searchable
                      creatable
                      onCreate={async (label) => {
                        const num = parseFloat(label.replace(',', '.'));
                        if (!num || num <= 0 || num > 100) {
                          throw new Error('Введите число от 0.1 до 100');
                        }
                        try {
                          const created = await createCoefficient(num);
                          await queryClient.invalidateQueries({
                            queryKey: ['dictionaries'],
                          });
                          return String(created.value);
                        } catch (err: any) {
                          if (err?.status === 409) {
                            return String(num);
                          }
                          throw err;
                        }
                      }}
                      placeholder={dictLoading ? '…' : 'Выберите'}
                    />
                  </div>
                </div>

                <label className="field">
                  <span className="field-label">Срок годности</span>
                  <input
                    className="input"
                    type="date"
                    value={row.expiryDate}
                    onChange={(e) =>
                      updateItem(row.key, { expiryDate: e.target.value })
                    }
                    disabled={submitting}
                  />
                  <small className="field-hint">
                    Пусто — авто из срока хранения товара
                  </small>
                </label>

                {/* Расчёт по позиции */}
                <div className="rounded-lg bg-brand-light px-3 py-2 text-body-sm text-text-primary flex flex-col gap-1">
                  {delivery > 0 && share > 0 && (
                    <>
                      <div className="flex justify-between">
                        <span>Доставка на позицию:</span>
                        <span className="font-medium">{share} ₽</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Доставка на единицу:</span>
                        <span className="font-medium">+{perUnit} ₽</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between border-t border-brand-secondary/20 pt-1">
                    <span>Себестоимость единицы:</span>
                    <span className="font-bold">{finalCost} ₽</span>
                  </div>
                  <div className="flex justify-between">
                    <span>
                      Цена продажи{' '}
                      {coef > 0 && `(×${coef}, ↑ до 10 ₽)`}:
                    </span>
                    <span className="font-bold text-brand">
                      {priceSell > 0 ? `${priceSell} ₽` : '—'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Кнопка «Добавить» — снизу под всеми позициями */}
          <button
            type="button"
            onClick={addItem}
            className="button button-secondary w-full"
            disabled={submitting || productsLoading}
          >
            <Plus className="h-4 w-4" />
            Добавить позицию
          </button>
        </div>

        {/* ---- Итого ---- */}
        <div className="frame flex flex-col gap-2 p-4">
          <div className="flex justify-between text-body-md">
            <span className="text-text-secondary">Сумма товаров</span>
            <span className="text-text-primary">
              {round2(totalItemsCost)} ₽
            </span>
          </div>
          <div className="flex justify-between text-body-md">
            <span className="text-text-secondary flex items-center gap-1.5">
              <Truck className="h-4 w-4" />
              Доставка
            </span>
            <span className="text-text-primary">{round2(delivery)} ₽</span>
          </div>
          <hr className="border-border/60" />
          <div className="flex justify-between text-heading-3">
            <span className="text-text-primary">Итого</span>
            <span className="text-brand">{round2(totalCost)} ₽</span>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-cancelled-bg px-4 py-3 text-body-md text-cancelled-text flex items-start gap-2">
            <X className="h-5 w-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            className="button button-tertiary"
            onClick={() => navigate(-1)}
            disabled={submitting}
          >
            Отмена
          </button>
          <button
            type="submit"
            className="button button-primary"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <span className="button-loader" /> Создание…
              </>
            ) : (
              <>
                <Check /> Создать поставку
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}