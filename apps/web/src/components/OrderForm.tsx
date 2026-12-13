import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  User,
  X,
} from 'lucide-react';
import type {
  CreateOrderDto,
  DeliveryType,
  Order,
  OrderItemInput,
  UpdateOrderDto,
} from '@flora/shared';
import { SearchableSelect, type Option } from './SearchableSelect';
import { ImageUploader } from './ImageUploader';
import { fetchBouquets } from '../api/bouquets';
import { fetchProducts } from '../api/products';
import { fetchOrders } from '../api/orders';
import { createDiscount } from '../api/discounts';
import { useDiscounts } from '../hooks/useDiscounts';
import { useClients } from '../hooks/useClients';

interface BouquetRow {
  key: string;
  bouquetId: string;
}

interface ProductRow {
  key: string;
  productId: string;
  quantity: string;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function getCurrentPrice(product: any): number {
  const avail = product.supplies.filter((s: any) => s.quantityCurrent > 0);
  const last =
    avail[avail.length - 1] ?? product.supplies[product.supplies.length - 1];
  return last?.priceSell ?? 0;
}

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function toTimeStr(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function combineDateTime(dateStr: string, timeStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [h, mi] = timeStr.split(':').map(Number);
  return new Date(y, m - 1, d, h, mi).toISOString();
}

interface OrderFormProps {
  mode: 'create' | 'edit';
  initial?: Order;
  initialClientId?: string;
  onSubmit: (dto: CreateOrderDto | UpdateOrderDto) => Promise<Order>;
  onSuccess: (order: Order) => void;
}

export function OrderForm({
  mode,
  initial,
  initialClientId,
  onSubmit,
  onSuccess,
}: OrderFormProps) {
  const queryClient = useQueryClient();

  // ---- Источники данных ----
  const { data: bouquets = [], isLoading: bouquetsLoading } = useQuery({
    queryKey: ['bouquets'],
    queryFn: fetchBouquets,
    staleTime: 60_000,
  });
  const { data: products = [], isLoading: productsLoading } = useQuery({
    queryKey: ['products', 'all', ''],
    queryFn: () => fetchProducts({ type: 'all' }),
    staleTime: 60_000,
  });
  const { data: discounts = [] } = useDiscounts();
  const { data: clientsList = [] } = useClients({ filter: 'all' });
  const { data: ordersHistory = [] } = useQuery({
    queryKey: ['orders', 'form-history'],
    queryFn: () => fetchOrders({}),
    staleTime: 60_000,
  });

  const availableBouquets = useMemo(
    () => bouquets.filter((b) => !b.disassembledAt),
    [bouquets],
  );
  const availableProducts = useMemo(
    () => products.filter((p) => p.totalQuantity > 0),
    [products],
  );
  const productMap = useMemo(
    () => new Map(products.map((p) => [String(p.id), p])),
    [products],
  );
  const bouquetMap = useMemo(
    () => new Map(bouquets.map((b) => [String(b.id), b])),
    [bouquets],
  );

  const knownAddresses = useMemo(() => {
    const set = new Set<string>();
    for (const o of ordersHistory) {
      if (o.address?.trim()) set.add(o.address.trim());
    }
    return Array.from(set);
  }, [ordersHistory]);

  // ---- Состояние формы ----
  const [clientId, setClientId] = useState(
    initial?.clientId ? String(initial.clientId) : (initialClientId ?? ''),
  );
  const [imageUrl, setImageUrl] = useState<string | null>(
    initial?.imageUrl ?? null,
  );
  const [recipientName, setRecipientName] = useState(
    initial?.recipientName ?? '',
  );
  const [recipientPhone, setRecipientPhone] = useState(
    initial?.recipientPhone ?? '',
  );
  const [deliveryType, setDeliveryType] = useState<DeliveryType>(
    initial?.deliveryType ?? 'delivery',
  );
  const [address, setAddress] = useState(initial?.address ?? '');

  const now = new Date();
  const initFrom = initial
    ? new Date(initial.deliveryFrom)
    : new Date(now.getTime() + 60 * 60 * 1000);
  const initTo = initial
    ? new Date(initial.deliveryTo)
    : new Date(now.getTime() + 120 * 60 * 1000);

  const [deliveryDate, setDeliveryDate] = useState(toDateStr(initFrom));
  const [timeFrom, setTimeFrom] = useState(toTimeStr(initFrom));
  const [timeTo, setTimeTo] = useState(toTimeStr(initTo));

  const [deliveryCost, setDeliveryCost] = useState(
    initial ? String(initial.deliveryCost) : '',
  );
  const [discountId, setDiscountId] = useState(
    initial?.discountId ? String(initial.discountId) : '',
  );
  const [note, setNote] = useState(initial?.note ?? '');

  // ---- Букеты (без quantity, без дублей) ----
  const initialBouquetRows: BouquetRow[] =
    initial?.items
      .filter((i) => i.bouquetId)
      .map((i) => ({
        key: crypto.randomUUID(),
        bouquetId: String(i.bouquetId),
      })) ?? [];

  // ---- Товары (с quantity) ----
  const initialProductRows: ProductRow[] =
    initial?.items
      .filter((i) => i.productId)
      .map((i) => ({
        key: crypto.randomUUID(),
        productId: String(i.productId),
        quantity: String(i.quantity),
      })) ?? [];

  const [bouquetRows, setBouquetRows] =
    useState<BouquetRow[]>(initialBouquetRows);
  const [productRows, setProductRows] =
    useState<ProductRow[]>(initialProductRows);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // ---- Авто-фото из первого букета (только для create) ----
  useEffect(() => {
    if (mode !== 'create' || imageUrl) return;
    const firstBouquet = bouquetRows.find((r) => r.bouquetId);
    if (!firstBouquet) return;
    const b = bouquetMap.get(firstBouquet.bouquetId);
    if (b?.imageUrl) setImageUrl(b.imageUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bouquetRows]);

  // ---- timeTo = timeFrom + 1ч ----
  useEffect(() => {
    if (!timeFrom) return;
    const [h, m] = timeFrom.split(':').map(Number);
    const to = new Date();
    to.setHours(h, m + 60, 0, 0);
    setTimeTo(toTimeStr(to));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeFrom]);

  // ---- Самовывоз → доставка = 0 ----
  useEffect(() => {
    if (deliveryType === 'pickup') {
      setDeliveryCost('0');
    }
  }, [deliveryType]);

  // ---- Опции для селектов ----
  const clientOptions: Option[] = useMemo(
    () => [
      { value: '', label: '— Без клиента —' },
      ...clientsList.map((c) => ({
        value: String(c.id),
        label: `${c.name}${c.phone ? ` • ${c.phone}` : ''}`,
      })),
    ],
    [clientsList],
  );

  const bouquetOptions: Option[] = useMemo(
    () =>
      availableBouquets.map((b) => ({
        value: String(b.id),
        label: `${b.name} — ${b.totalCost} ₽`,
      })),
    [availableBouquets],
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

  const discountOptions: Option[] = useMemo(
    () => [
      { value: '', label: 'Без скидки' },
      ...discounts.map((d) => ({
        value: String(d.id),
        label: `${d.name} (−${d.percent}%)`,
      })),
    ],
    [discounts],
  );

  // ---- Расчёты ----
  const itemsTotal = useMemo(() => {
    const b = bouquetRows.reduce((sum, r) => {
      const bouquet = bouquetMap.get(r.bouquetId);
      return bouquet ? sum + bouquet.totalCost : sum;
    }, 0);
    const p = productRows.reduce((sum, r) => {
      const product = productMap.get(r.productId);
      const q = parseInt(r.quantity, 10) || 0;
      return product ? sum + getCurrentPrice(product) * q : sum;
    }, 0);
    return round2(b + p);
  }, [bouquetRows, productRows, bouquetMap, productMap]);

  const delivery = deliveryType === 'pickup' ? 0 : parseFloat(deliveryCost) || 0;

  const discountPercent = useMemo(() => {
    if (!discountId) return 0;
    return discounts.find((x) => String(x.id) === discountId)?.percent ?? 0;
  }, [discountId, discounts]);

  const discountAmount = round2((itemsTotal * discountPercent) / 100);
  const totalCost = round2(itemsTotal + delivery - discountAmount);

  // ---- Действия ----
  function handleClientChange(newId: string) {
    setClientId(newId);
    if (!newId) return;
    const client = clientsList.find((c) => String(c.id) === newId);
    if (!client) return;
    if (client.name) setRecipientName(client.name);
    if (client.phone) setRecipientPhone(client.phone);
    if (client.address) setAddress(client.address);
  }

  function addBouquetRow() {
    setBouquetRows((prev) => [
      ...prev,
      { key: crypto.randomUUID(), bouquetId: '' },
    ]);
  }

  function addProductRow() {
    setProductRows((prev) => [
      ...prev,
      { key: crypto.randomUUID(), productId: '', quantity: '1' },
    ]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const items: OrderItemInput[] = [];

    for (const r of bouquetRows) {
      if (!r.bouquetId) continue;
      items.push({
        type: 'bouquet',
        bouquetId: Number(r.bouquetId),
        quantity: 1,
      });
    }
    for (const r of productRows) {
      if (!r.productId) continue;
      const q = parseInt(r.quantity, 10);
      if (!q || q <= 0) {
        return setError('Количество товаров должно быть положительным');
      }
      items.push({
        type: 'product',
        productId: Number(r.productId),
        quantity: q,
      });
    }

    if (items.length === 0) {
      return setError('Добавьте хотя бы один букет или товар');
    }

    let deliveryFrom: string;
    let deliveryTo: string;
    try {
      deliveryFrom = combineDateTime(deliveryDate, timeFrom);
      deliveryTo = combineDateTime(deliveryDate, timeTo);
    } catch {
      return setError('Некорректная дата/время');
    }
    if (new Date(deliveryFrom) >= new Date(deliveryTo)) {
      return setError('Конец интервала должен быть позже начала');
    }

    const dto: CreateOrderDto | UpdateOrderDto = {
      clientId: clientId ? Number(clientId) : null,
      recipientName: recipientName.trim() || null,
      recipientPhone: recipientPhone.trim() || null,
      deliveryType,
      address: address.trim() || null,
      deliveryFrom,
      deliveryTo,
      deliveryCost: deliveryType === 'pickup' ? 0 : delivery,
      discountId: discountId ? Number(discountId) : null,
      imageUrl,
      note: note.trim() || undefined,
      items,
    };

    setSubmitting(true);
    try {
      const order = await onSubmit(dto);
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order', order.id] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['client'] });
      onSuccess(order);
    } catch (err: any) {
      setError(err?.message ?? 'Не удалось сохранить заказ');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {/* ================= Фото ================= */}
      <div className="frame flex flex-col gap-3 p-4">
        <h2 className="text-heading-3 text-text-primary">Фото на карточку</h2>
        <ImageUploader value={imageUrl} onChange={setImageUrl} />
      </div>

      {/* ================= Клиент ================= */}
      <div className="frame flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-heading-3 text-text-primary flex items-center gap-2">
            <User className="h-4 w-4" />
            Клиент
          </h2>
          <span className="text-body-sm text-text-tertiary">необязательно</span>
        </div>

        <label className="field">
          <span className="field-label">Из базы клиентов</span>
          <SearchableSelect
            options={clientOptions}
            value={clientId}
            onChange={handleClientChange}
            searchable
            placeholder="Выберите клиента"
          />
          <small className="field-hint">
            Данные получателя подставятся автоматически, можно изменить
          </small>
        </label>
      </div>

      {/* ================= Состав ================= */}
      <div className="frame flex flex-col gap-3 p-4">
        <h2 className="text-heading-3 text-text-primary">Состав заказа</h2>

        {/* Букеты */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-body-sm font-medium text-text-secondary flex items-center gap-1.5">
              <Sparkles className="h-4 w-4" />
              Букеты
            </span>
            <button
              type="button"
              onClick={addBouquetRow}
              className="button button-secondary button-sm"
              disabled={submitting || bouquetsLoading}
            >
              <Plus className="h-4 w-4" />
              Букет
            </button>
          </div>

          {bouquetRows.length === 0 ? (
            <div className="text-body-sm text-text-tertiary text-center py-2">
              Букетов нет
            </div>
          ) : (
            bouquetRows.map((row) => {
              const otherSelected = new Set(
                bouquetRows
                  .filter((r) => r.key !== row.key)
                  .map((r) => r.bouquetId)
                  .filter(Boolean),
              );
              const availableForRow = bouquetOptions.filter(
                (o) =>
                  o.value === row.bouquetId || !otherSelected.has(o.value),
              );

              return (
                <div
                  key={row.key}
                  className="grid grid-cols-[1fr_32px] gap-2 items-end"
                >
                  <SearchableSelect
                    options={availableForRow}
                    value={row.bouquetId}
                    onChange={(v) =>
                      setBouquetRows((prev) =>
                        prev.map((r) =>
                          r.key === row.key ? { ...r, bouquetId: v } : r,
                        ),
                      )
                    }
                    searchable
                    placeholder="Букет"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setBouquetRows((prev) =>
                        prev.filter((r) => r.key !== row.key),
                      )
                    }
                    className="rounded-lg p-1.5 text-text-tertiary hover:bg-cancelled-bg hover:text-cancelled-text transition-colors"
                    aria-label="Удалить"
                    disabled={submitting}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Товары */}
        <div className="flex flex-col gap-2 mt-2">
          <div className="flex items-center justify-between">
            <span className="text-body-sm font-medium text-text-secondary flex items-center gap-1.5">
              <ShoppingBag className="h-4 w-4" />
              Товары
            </span>
            <button
              type="button"
              onClick={addProductRow}
              className="button button-secondary button-sm"
              disabled={submitting || productsLoading}
            >
              <Plus className="h-4 w-4" />
              Товар
            </button>
          </div>

          {productRows.length === 0 ? (
            <div className="text-body-sm text-text-tertiary text-center py-2">
              Товаров нет
            </div>
          ) : (
            productRows.map((row) => {
              const p = productMap.get(row.productId);
              const q = parseInt(row.quantity, 10) || 0;
              const lineTotal = p ? round2(getCurrentPrice(p) * q) : 0;
              return (
                <div
                  key={row.key}
                  className="grid grid-cols-[1fr_80px_100px_32px] gap-2 items-end"
                >
                  <SearchableSelect
                    options={productOptions}
                    value={row.productId}
                    onChange={(v) =>
                      setProductRows((prev) =>
                        prev.map((r) =>
                          r.key === row.key ? { ...r, productId: v } : r,
                        ),
                      )
                    }
                    searchable
                    placeholder="Товар"
                  />
                  <input
                    className="input"
                    type="number"
                    min={1}
                    step="1"
                    value={row.quantity}
                    onChange={(e) =>
                      setProductRows((prev) =>
                        prev.map((r) =>
                          r.key === row.key
                            ? { ...r, quantity: e.target.value }
                            : r,
                        ),
                      )
                    }
                    disabled={submitting}
                  />
                  <div className="text-body-md text-text-primary text-right pr-1 pb-2">
                    {lineTotal} ₽
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setProductRows((prev) =>
                        prev.filter((r) => r.key !== row.key),
                      )
                    }
                    className="rounded-lg p-1.5 text-text-tertiary hover:bg-cancelled-bg hover:text-cancelled-text transition-colors"
                    aria-label="Удалить"
                    disabled={submitting}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ================= Получатель ================= */}
      <div className="frame flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-heading-3 text-text-primary">Получатель</h2>
          <span className="text-body-sm text-text-tertiary">
            можно заполнить позже
          </span>
        </div>
        <label className="field">
          <span className="field-label">Имя</span>
          <input
            className="input"
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
            placeholder="Как обращаться"
            disabled={submitting}
          />
        </label>
        <label className="field">
          <span className="field-label">Телефон</span>
          <input
            className="input"
            type="tel"
            value={recipientPhone}
            onChange={(e) => setRecipientPhone(e.target.value)}
            placeholder="+7 (900) 000-00-00"
            disabled={submitting}
          />
        </label>
      </div>

      {/* ================= Доставка ================= */}
      <div className="frame flex flex-col gap-3 p-4">
        <h2 className="text-heading-3 text-text-primary">Доставка</h2>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setDeliveryType('delivery')}
            className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg transition-colors ${
              deliveryType === 'delivery'
                ? 'bg-brand text-white'
                : 'bg-surface text-text-secondary hover:bg-border'
            }`}
          >
            <Truck className="h-4 w-4" />
            Доставка
          </button>
          <button
            type="button"
            onClick={() => setDeliveryType('pickup')}
            className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg transition-colors ${
              deliveryType === 'pickup'
                ? 'bg-brand text-white'
                : 'bg-surface text-text-secondary hover:bg-border'
            }`}
          >
            Самовывоз
          </button>
        </div>

        <label className="field">
          <span className="field-label">Адрес</span>
          <input
            className="input"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={
              deliveryType === 'pickup'
                ? 'Необязательно'
                : 'Улица, дом, квартира'
            }
            list="known-addresses"
            disabled={submitting}
          />
          <datalist id="known-addresses">
            {knownAddresses.map((a) => (
              <option key={a} value={a} />
            ))}
          </datalist>
        </label>

        <div className="grid grid-cols-3 gap-3">
          <label className="field">
            <span className="field-label">Дата</span>
            <input
              className="input"
              type="date"
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              disabled={submitting}
            />
          </label>
          <label className="field">
            <span className="field-label">С</span>
            <input
              className="input"
              type="time"
              value={timeFrom}
              onChange={(e) => setTimeFrom(e.target.value)}
              disabled={submitting}
            />
          </label>
          <label className="field">
            <span className="field-label">По</span>
            <input
              className="input"
              type="time"
              value={timeTo}
              onChange={(e) => setTimeTo(e.target.value)}
              disabled={submitting}
            />
          </label>
        </div>

        {deliveryType === 'delivery' ? (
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
          </label>
        ) : (
          <div className="flex items-center gap-2 text-body-sm text-text-secondary">
            <Truck className="h-4 w-4" />
            Самовывоз — доставка{' '}
            <strong className="text-text-primary">0 ₽</strong>
          </div>
        )}
      </div>

      {/* ================= Оплата ================= */}
      <div className="frame flex flex-col gap-3 p-4">
        <h2 className="text-heading-3 text-text-primary">Оплата</h2>

        <label className="field">
          <span className="field-label">Скидка</span>
          <SearchableSelect
            options={discountOptions}
            value={discountId}
            onChange={setDiscountId}
            searchable
            creatable
            onCreate={async (label) => {
              const cleaned = label
                .trim()
                .replace('%', '')
                .replace(',', '.');
              if (cleaned === '' || cleaned === '0') {
                return '';
              }
              const num = parseFloat(cleaned);
              if (!num || num <= 0 || num > 100) {
                throw new Error('Введите процент от 0.1 до 100');
              }
              try {
                const created = await createDiscount({ percent: num });
                await queryClient.invalidateQueries({
                  queryKey: ['discounts'],
                });
                return String(created.id);
              } catch (err: any) {
                if (err?.status === 409) {
                  const existing = discounts.find(
                    (d) => d.percent === num,
                  );
                  if (existing) return String(existing.id);
                }
                throw err;
              }
            }}
            placeholder="Выберите или введите %"
          />
          <small className="field-hint">
            Введите новый процент — сохранится для выбора в следующих заказах
          </small>
        </label>

        <div className="flex flex-col gap-2 mt-2">
          <div className="flex justify-between text-body-md">
            <span className="text-text-secondary">Товары</span>
            <span className="text-text-primary">{itemsTotal} ₽</span>
          </div>
          <div className="flex justify-between text-body-md">
            <span className="text-text-secondary">Доставка</span>
            <span className="text-text-primary">{delivery} ₽</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between text-body-md">
              <span className="text-text-secondary">
                Скидка ({discountPercent}%)
              </span>
              <span className="text-cancelled-text">
                −{discountAmount} ₽
              </span>
            </div>
          )}
          <hr className="border-border/60" />
          <div className="flex justify-between text-heading-2">
            <span className="text-text-primary">Итого</span>
            <span className="text-brand">{totalCost} ₽</span>
          </div>
        </div>
      </div>

      {/* ================= Примечание ================= */}
      <div className="frame flex flex-col gap-3 p-4">
        <label className="field">
          <span className="field-label">Примечание</span>
          <textarea
            className="input input-textarea"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Необязательно"
            disabled={submitting}
          />
        </label>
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
          onClick={() => history.back()}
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
              <span className="button-loader" />{' '}
              {mode === 'create' ? 'Создание…' : 'Сохранение…'}
            </>
          ) : mode === 'create' ? (
            'Создать заказ'
          ) : (
            'Сохранить изменения'
          )}
        </button>
      </div>
    </form>
  );
}