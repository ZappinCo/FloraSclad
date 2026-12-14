import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Plus, Trash2, X } from 'lucide-react';
import type { BouquetType, CreateBouquetDto, GoodItem } from '@flora/shared';
import { BOUQUET_TYPE_LABELS } from '@flora/shared';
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

function parseQty(raw: string): number {
  const n = parseFloat(raw.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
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
        return {
          value: String(p.id),
          label: `${parts.join(' • ')} — ${getCurrentPrice(p)} ₽ (${p.totalQuantity} шт.)`,
        };
      }),
    [availableProducts],
  );

  const [type, setType] = useState<BouquetType>('shop_window');
  const [name, setName] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [referenceUrl, setReferenceUrl] = useState<string | null>(null);
  const [customerNote, setCustomerNote] = useState('');
  const [requestedPrice, setRequestedPrice] = useState('');
  const [workCost, setWorkCost] = useState('500');
  const [items, setItems] = useState<ItemRow[]>([emptyRow()]);
  const [error, setError] = useState<string | null>(null);

  const parsedItems = items.map((row) => {
    const product = productMap.get(row.productId);
    const quantity = parseQty(row.quantity);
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
      navigate(`/bouquets/${bouquet.id}`);
    },
    onError: (err: Error) =>
      setError(err.message || 'Не удалось создать букет'),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!name.trim()) return setError('Введите название букета');

    const cleaned = items.filter(
      (r) => r.productId && parseQty(r.quantity) > 0,
    );

    if (type === 'shop_window' && cleaned.length === 0) {
      return setError('Букет на витрину должен содержать хотя бы один товар');
    }

    for (const row of cleaned) {
      const product = productMap.get(row.productId);
      const q = parseQty(row.quantity);
      if (!q || q <= 0)
        return setError('Количество должно быть положительным');
      if (product && q > product.totalQuantity) {
        return setError(
          `«${product.name}»: на складе ${product.totalQuantity}, нужно ${q}`,
        );
      }
    }

    mutation.mutate({
      name: name.trim(),
      type,
      workCost: work,
      imageUrl,
      referenceUrl,
      customerNote: customerNote.trim() || null,
      requestedPrice: requestedPrice ? Number(requestedPrice) : null,
      items: cleaned.map((r) => ({
        productId: Number(r.productId),
        quantity: parseQty(r.quantity),
      })),
    });
  }

  const submitting = mutation.isPending;

  return (
    <div className="mx-auto max-w-3xl p-5 pb-24">
      <header className="mb-6 flex items-center gap-3">
        <BackButton />
        <div>
          <h1 className="text-heading-1 text-brand">Новый букет</h1>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {/* Тип */}
        <div className="frame flex flex-col gap-3 p-4">
          <h2 className="text-heading-3 text-text-primary">Тип букета</h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setType('shop_window')}
              className={`flex-1 px-3 py-2 rounded-lg transition-colors ${
                type === 'shop_window'
                  ? 'bg-brand text-white'
                  : 'bg-surface text-text-secondary hover:bg-border'
              }`}
            >
              {BOUQUET_TYPE_LABELS.shop_window}
            </button>
            <button
              type="button"
              onClick={() => setType('order')}
              className={`flex-1 px-3 py-2 rounded-lg transition-colors ${
                type === 'order'
                  ? 'bg-brand text-white'
                  : 'bg-surface text-text-secondary hover:bg-border'
              }`}
            >
              {BOUQUET_TYPE_LABELS.order}
            </button>
          </div>
          <small className="field-hint">
            {type === 'shop_window'
              ? 'Букет на витрине — доступен сразу для заказов, не требует согласования'
              : 'Букет к заказу — требует согласования, можно создать пустым'}
          </small>
        </div>

        {/* Основное */}
        <div className="frame flex flex-col gap-3 p-4">
          <label className="field">
            <span className="field-label">Название</span>
            <input
              className="input"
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
              disabled={submitting}
            />
          </label>
        </div>

        {/* Фото */}
        <div className="frame flex flex-col gap-3 p-4">
          <h2 className="text-heading-3 text-text-primary">
            Фото готового букета
          </h2>
          <ImageUploader value={imageUrl} onChange={setImageUrl} />
        </div>

        {/* Для order */}
        {type === 'order' && (
          <div className="frame flex flex-col gap-3 p-4">
            <h2 className="text-heading-3 text-text-primary">
              Пожелания клиента
            </h2>

            <div>
              <div className="field-label mb-2">Референс</div>
              <ImageUploader
                value={referenceUrl}
                onChange={setReferenceUrl}
              />
            </div>

            <label className="field">
              <span className="field-label">Комментарий клиента</span>
              <textarea
                className="input input-textarea"
                rows={3}
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="Например, «нежные пастельные тона»"
                disabled={submitting}
              />
            </label>

            <label className="field">
              <span className="field-label">Ожидаемая стоимость, ₽</span>
              <input
                className="input"
                type="number"
                min={0}
                step="0.01"
                value={requestedPrice}
                onChange={(e) => setRequestedPrice(e.target.value)}
                placeholder="Со слов клиента"
                disabled={submitting}
              />
            </label>
          </div>
        )}

        {/* Состав */}
        <div className="frame flex flex-col gap-3 p-4">
          <h2 className="text-heading-3 text-text-primary">
            Состав ({items.filter((i) => i.productId).length})
          </h2>

          {items.map((row) => {
            const product = productMap.get(row.productId);
            const q = parseQty(row.quantity);
            const lineTotal = product
              ? round2(getCurrentPrice(product) * q)
              : 0;
            return (
              <div
                key={row.key}
                className="grid grid-cols-[1fr_90px_100px_32px] gap-2 items-end"
              >
                <SearchableSelect
                  options={productOptions}
                  value={row.productId}
                  onChange={(v) => updateItem(row.key, { productId: v })}
                  searchable
                  placeholder="Товар"
                />
                <input
                  className="input"
                  type="number"
                  min={0.001}
                  step={0.001}
                  value={row.quantity}
                  onChange={(e) =>
                    updateItem(row.key, { quantity: e.target.value })
                  }
                  disabled={submitting}
                />
                <div className="text-body-md text-text-primary text-right pb-2">
                  {lineTotal} ₽
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(row.key)}
                  className="rounded-lg p-1.5 text-text-tertiary hover:bg-cancelled-bg hover:text-cancelled-text"
                  disabled={submitting || items.length === 1}
                  aria-label="Удалить"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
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
            Добавить товар
          </button>
        </div>

        {/* Итого */}
        <div className="frame flex flex-col gap-2 p-4">
          <div className="flex justify-between text-body-md">
            <span className="text-text-secondary">Товары</span>
            <span className="text-text-primary">{itemsTotal} ₽</span>
          </div>
          <div className="flex justify-between text-body-md">
            <span className="text-text-secondary">Работа флориста</span>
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
                <Check /> Создать
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}