import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Plus, Sparkles, Trash2, X } from 'lucide-react';
import type { CreateBouquetDto, GoodItem } from '@flora/shared';
import { BackButton } from '../components/BackButton';
import { SearchableSelect, type Option } from '../components/SearchableSelect';
import { ImageUploader } from '../components/ImageUploader';
import { fetchProducts } from '../api/products';
import { createBouquet } from '../api/bouquets';

interface ItemRow {
  key: string;
  productId: string;
  quantity: string;
}

function emptyRow(): ItemRow {
  return { key: crypto.randomUUID(), productId: '', quantity: '1' };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function getCurrentPrice(product: GoodItem): number {
  const available = product.supplies.filter((s) => s.quantityCurrent > 0);
  const last =
    available[available.length - 1] ??
    product.supplies[product.supplies.length - 1];
  return last?.priceSell ?? 0;
}

export function BouquetCreatePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: products = [], isLoading: productsLoading } = useQuery({
    queryKey: ['products', 'all', ''],
    queryFn: () => fetchProducts({ type: 'all' }),
    staleTime: 60_000,
  });

  const availableProducts = useMemo(
    () => products.filter((p) => p.totalQuantity > 0),
    [products],
  );

  const productMap = useMemo(
    () => new Map(products.map((p) => [String(p.id), p])),
    [products],
  );

  const productOptions: Option[] = useMemo(
    () =>
      availableProducts.map((p) => {
        const parts = [p.name];
        if (p.color) parts.push(p.color.name);
        if (p.size) parts.push(`${p.size.lengthCm} см`);
        const price = getCurrentPrice(p);
        return {
          value: String(p.id),
          label: `${parts.join(' • ')} — ${price} ₽ (${p.totalQuantity} шт.)`,
        };
      }),
    [availableProducts],
  );

  const [name, setName] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [workCost, setWorkCost] = useState('500');
  const [items, setItems] = useState<ItemRow[]>([emptyRow()]);
  const [error, setError] = useState<string | null>(null);

  const parsedItems = items.map((row) => {
    const product = productMap.get(row.productId);
    const quantity = parseInt(row.quantity, 10) || 0;
    const pricePerUnit = product ? getCurrentPrice(product) : 0;
    return {
      productId: Number(row.productId) || 0,
      quantity,
      pricePerUnit,
      lineTotal: round2(quantity * pricePerUnit),
    };
  });

  const itemsTotal = round2(
    parsedItems.reduce((sum, i) => sum + i.lineTotal, 0),
  );
  const work = parseFloat(workCost) || 0;
  const totalCost = round2(itemsTotal + work);

  function updateItem(key: string, patch: Partial<ItemRow>) {
    setItems((prev) =>
      prev.map((r) => (r.key === key ? { ...r, ...patch } : r)),
    );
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
    mutationFn: (dto: CreateBouquetDto) => createBouquet(dto),
    onSuccess: (bouquet) => {
      queryClient.invalidateQueries({ queryKey: ['bouquets'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product'] });
      navigate(`/bouquets/${bouquet.id}`);
    },
    onError: (err: Error) =>
      setError(err.message || 'Не удалось создать букет'),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Введите название букета');
      return;
    }
    if (isNaN(work) || work < 0) {
      setError('Работа флориста должна быть числом ≥ 0');
      return;
    }

    const cleaned = items.filter(
      (r) => r.productId && Number(r.quantity) > 0,
    );
    if (cleaned.length === 0) {
      setError('Добавьте хотя бы один товар');
      return;
    }

    // Проверка остатков на клиенте (до запроса)
    for (const row of cleaned) {
      const product = productMap.get(row.productId);
      const q = parseInt(row.quantity, 10);
      if (!q || q <= 0) {
        setError('Количество должно быть положительным');
        return;
      }
      if (product && q > product.totalQuantity) {
        setError(
          `«${product.name}»: на складе ${product.totalQuantity} шт, нужно ${q}`,
        );
        return;
      }
    }

    mutation.mutate({
      name: name.trim(),
      workCost: work,
      imageUrl,
      items: cleaned.map((r) => ({
        productId: Number(r.productId),
        quantity: parseInt(r.quantity, 10),
      })),
    });
  }

  const submitting = mutation.isPending;

  return (
    <div className="mx-auto max-w-3xl p-5 pb-24">
      <header className="mb-6 flex items-center gap-3">
        <BackButton />
        <div>
          <h1 className="text-heading-1 text-brand">Сборка букета</h1>
          <p className="text-body-md text-text-secondary mt-1">
            Состав, работа флориста и итоговая стоимость
          </p>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {/* ---- Фото ---- */}
        <div className="frame flex flex-col gap-3 p-4">
          <h2 className="text-heading-3 text-text-primary">Фото букета</h2>
          <ImageUploader value={imageUrl} onChange={setImageUrl} />
        </div>

        {/* ---- Общие ---- */}
        <div className="frame flex flex-col gap-3 p-4">
          <label className="field">
            <span className="field-label">Название букета</span>
            <input
              className="input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например, Весенний микс"
              disabled={submitting}
            />
          </label>

          <label className="field">
            <span className="field-label">Работа флориста, ₽</span>
            <input
              className="input"
              type="number"
              min={0}
              step="10"
              value={workCost}
              onChange={(e) => setWorkCost(e.target.value)}
              placeholder="500"
              disabled={submitting}
            />
            <small className="field-hint">
              Фиксированная сумма, прибавится к стоимости товаров
            </small>
          </label>
        </div>

        {/* ---- Состав ---- */}
        <div className="flex flex-col gap-3">
          <h2 className="text-heading-3 text-text-primary">
            Состав ({items.length})
          </h2>

          {items.map((row, index) => {
            const product = productMap.get(row.productId);
            const quantity = parseInt(row.quantity, 10) || 0;
            const pricePerUnit = product ? getCurrentPrice(product) : 0;
            const lineTotal = round2(quantity * pricePerUnit);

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
                    onChange={(v) =>
                      updateItem(row.key, { productId: v })
                    }
                    searchable
                    placeholder={
                      productsLoading ? 'Загрузка…' : 'Выберите товар'
                    }
                  />
                  {product && (
                    <small className="field-hint">
                      В наличии: {product.totalQuantity} шт. • цена{' '}
                      {pricePerUnit} ₽/шт
                    </small>
                  )}
                </label>

                <div className="grid grid-cols-2 gap-3 items-end">
                  <label className="field">
                    <span className="field-label">Количество</span>
                    <input
                      className="input"
                      type="number"
                      min={1}
                      step="1"
                      max={product?.totalQuantity || undefined}
                      value={row.quantity}
                      onChange={(e) =>
                        updateItem(row.key, { quantity: e.target.value })
                      }
                      disabled={submitting}
                    />
                  </label>

                  <div className="field">
                    <span className="field-label">Стоимость</span>
                    <div className="input flex items-center justify-end bg-surface text-text-primary font-medium">
                      {lineTotal} ₽
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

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
            <span className="text-text-secondary">Стоимость товаров</span>
            <span className="text-text-primary">{itemsTotal} ₽</span>
          </div>
          <div className="flex justify-between text-body-md">
            <span className="text-text-secondary flex items-center gap-1.5">
              <Sparkles className="h-4 w-4" />
              Работа флориста
            </span>
            <span className="text-text-primary">{round2(work)} ₽</span>
          </div>
          <hr className="border-border/60" />
          <div className="flex justify-between text-heading-2">
            <span className="text-text-primary">Итого</span>
            <span className="text-brand">{totalCost} ₽</span>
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
                <Check /> Собрать букет
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}