// src/pages/ExamplePage.tsx
import { useState } from 'react';
import { Plus, Package, ArrowRight } from 'lucide-react';
import { SearchableSelect } from '../components/SearchableSelect';
import { ActionCard } from '../components/ActionCard';

export function ExamplePage() {
  return (
    <div className="mx-auto max-w-5xl space-y-12 p-6 md:p-10">
      <header>
        <h1 className="text-2xl font-bold text-text-primary">UI Kit · FloraСклад</h1>
        <p className="mt-1 text-sm text-text-secondary">
          Все классы из <code>@layer components</code>: типографика, кнопки, карточки, бейджи, инпуты
        </p>
      </header>

      <TypographySection />
      <ButtonSection />
      <ActionCardSection />
      <BadgeSection />
      <BadgeCountSection />
      <InputSection />
      <SearchableSelectSection />
    </div>
  );
}

/* ============================================================
   ACTION CARDS (Быстрые действия)
   ============================================================ */
function ActionCardSection() {
  return (
    <section className="space-y-10">
      <SectionTitle id="action-card" title="Action Card" hint=".action-card" />

      <SubSection title="Варианты (variant)">
        <Grid cols={3}>
          <Demo label="variant='green' (bg-brand-light)">
            <ActionCard
              to="/orders/new"
              icon={<Plus className="h-8 w-8 text-text-primary" strokeWidth={2} />}
              label="Новый заказ"
              variant="green"
            />
          </Demo>

          <Demo label="variant='beige' (bg-surface-secondary)">
            <ActionCard
              to="/supplies/new"
              icon={<Package className="h-8 w-8 text-text-primary" strokeWidth={2} />}
              label="Приемка"
              variant="beige"
            />
          </Demo>

          <Demo label="С любой другой иконкой">
            <ActionCard
              to="/analytics"
              icon={<ArrowRight className="h-8 w-8 text-text-primary" strokeWidth={2} />}
              label="Аналитика"
              variant="green"
            />
          </Demo>
        </Grid>
      </SubSection>

      <SubSection title="В реальном интерфейсе (сетка)">
        <div className="max-w-md">
          <div className="grid grid-cols-2 gap-4">
            <ActionCard
              to="/orders/new"
              icon={<Plus className="h-8 w-8 text-text-primary" strokeWidth={2} />}
              label="Новый заказ"
              variant="green"
            />
            <ActionCard
              to="/supplies/new"
              icon={<Package className="h-8 w-8 text-text-primary" strokeWidth={2} />}
              label="Приемка"
              variant="beige"
            />
          </div>
        </div>
      </SubSection>
    </section>
  );
}

/* ============================================================
   SEARCHABLE SELECT (COMBOBOX)
   ============================================================ */
function SearchableSelectSection() {
  const [cities, setCities] = useState([
    { value: 'msk', label: 'Москва' },
    { value: 'spb', label: 'Санкт-Петербург' },
    { value: 'nsk', label: 'Новосибирск' },
    { value: 'ekb', label: 'Екатеринбург' },
    { value: 'kzn', label: 'Казань' },
  ]);

  const [city, setCity] = useState('');
  const [courier, setCourier] = useState('');
  const [status, setStatus] = useState('new');

  const couriers = [
    { value: 'ivanov', label: 'Иван Иванов' },
    { value: 'petrov', label: 'Петр Петров' },
    { value: 'sidorov', label: 'Сидор Сидоров' },
  ];

  const statuses = [
    { value: 'new', label: 'Новый' },
    { value: 'assembled', label: 'Собран' },
    { value: 'delivery', label: 'У курьера' },
    { value: 'completed', label: 'Доставлен' },
    { value: 'cancelled', label: 'Отменён' },
  ];

  const handleCreateCity = (newCityName: string) => {
    const newValue = newCityName.toLowerCase().replace(/\s+/g, '-');
    setCities((prev) => [...prev, { value: newValue, label: newCityName }]);
    return newValue;
  };

  return (
    <section className="space-y-10">
      <SectionTitle id="combobox" title="Combobox / Select" hint=".combobox + .combobox-dropdown" />

      <SubSection title="Примеры использования">
        <Grid cols={3}>
          <Demo label="Creatable (ввод + Enter = создать)">
            <SearchableSelect
              label="Город доставки"
              placeholder="Введите город..."
              options={cities}
              value={city}
              onChange={setCity}
              searchable={true}
              creatable={true}
              onCreate={handleCreateCity}
            />
          </Demo>

          <Demo label="Поиск без создания (strict)">
            <SearchableSelect
              label="Курьер"
              placeholder="Поиск по имени..."
              options={couriers}
              value={courier}
              onChange={setCourier}
              searchable={true}
              creatable={false}
            />
          </Demo>

          <Demo label="Без поиска (только выбор)">
            <SearchableSelect
              label="Статус заказа"
              placeholder="Выберите статус"
              options={statuses}
              value={status}
              onChange={setStatus}
              searchable={false}
            />
          </Demo>
        </Grid>
      </SubSection>
    </section>
  );
}

/* ============================================================
   TYPOGRAPHY
   ============================================================ */
function TypographySection() {
  const rows: Array<[string, string, string]> = [
    ['text-display', '32/40 · 700', '18 450 ₽'],
    ['text-heading-1', '24/32 · 700', 'Заказы'],
    ['text-heading-2', '20/28 · 600', 'Ближайшие заказы'],
    ['text-heading-3', '18/24 · 600', 'Заказ №1045'],
    ['text-body-lg', '16/24 · 400', 'Букет из пионовидных роз'],
    ['text-body-md', '14/20 · 400', 'Доставка с 10:00 до 13:00'],
    ['text-body-sm', '12/16 · 400', '30 ноября'],
    ['text-body-xs', '10/14 · 400', 'Подпись'],
    ['text-button', '16/24 · 500', 'Создать заказ'],
    ['text-label', '12/16 · 500', 'Оплачен'],
    ['text-caption', '12/16 · 400', 'Подсказка'],
  ];

  return (
    <section className="space-y-6">
      <SectionTitle id="typography" title="Typography" hint=".text-{type}" />
      <SubSection title="Стили текста">
        <div className="divide-y divide-border rounded-lg border border-border bg-background">
          {rows.map(([cls, meta, sample]) => (
            <div key={cls} className="grid grid-cols-[180px_1fr] items-center gap-4 px-4 py-3">
              <div>
                <code className="text-xs text-text-secondary">.{cls}</code>
                <div className="text-[10px] text-text-tertiary">{meta}</div>
              </div>
              <div className={cls}>{sample}</div>
            </div>
          ))}
        </div>
      </SubSection>
    </section>
  );
}

/* ============================================================
   BUTTONS
   ============================================================ */
function ButtonSection() {
  return (
    <section className="space-y-10">
      <SectionTitle id="button" title="Button" hint=".button + .button-{variant}" />

      <SubSection title="Варианты (.button-{variant})">
        <Grid cols={3}>
          <Demo label=".button-primary">
            <button className="button button-primary">Создать заказ</button>
          </Demo>
          <Demo label=".button-secondary">
            <button className="button button-secondary">Редактировать</button>
          </Demo>
          <Demo label=".button-outline">
            <button className="button button-outline">Отменить</button>
          </Demo>
          <Demo label=".button-tertiary">
            <button className="button button-tertiary">Фильтры</button>
          </Demo>
          <Demo label=".button-ghost">
            <button className="button button-ghost">Посмотреть все</button>
          </Demo>
          <Demo label=".button-danger">
            <button className="button button-danger">Удалить</button>
          </Demo>
        </Grid>
      </SubSection>

      <SubSection title="Размеры (.button-{size})">
        <Grid cols={3}>
          <Demo label=".button-sm">
            <button className="button button-primary button-sm">Small</button>
          </Demo>
          <Demo label=".button-md">
            <button className="button button-primary button-md">Medium</button>
          </Demo>
          <Demo label=".button-lg">
            <button className="button button-primary button-lg">Large</button>
          </Demo>
        </Grid>
      </SubSection>

      <SubSection title="Матрица: вариант × размер">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-wide text-text-secondary">
                <th className="py-2 pr-4">Вариант</th>
                <th className="py-2 pr-4">sm</th>
                <th className="py-2 pr-4">md</th>
                <th className="py-2">lg</th>
              </tr>
            </thead>
            <tbody>
              {([
                ['primary', 'Primary'],
                ['secondary', 'Secondary'],
                ['outline', 'Outline'],
                ['tertiary', 'Tertiary'],
                ['ghost', 'Ghost'],
                ['danger', 'Danger'],
              ] as const).map(([variant, label]) => (
                <tr key={variant} className="border-b border-border/60">
                  <td className="py-3 pr-4 font-mono text-xs text-text-secondary">
                    .button-{variant}
                  </td>
                  <td className="py-3 pr-4">
                    <button className={`button button-${variant} button-sm`}>{label}</button>
                  </td>
                  <td className="py-3 pr-4">
                    <button className={`button button-${variant} button-md`}>{label}</button>
                  </td>
                  <td className="py-3">
                    <button className={`button button-${variant} button-lg`}>{label}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SubSection>

      <SubSection title="Состояния">
        <Grid cols={4}>
          <Demo label="default">
            <button className="button button-primary">Default</button>
          </Demo>
          <Demo label=":hover (наведите)">
            <button className="button button-primary">Hover me</button>
          </Demo>
          <Demo label=":disabled">
            <button className="button button-primary" disabled>Disabled</button>
          </Demo>
          <Demo label="loading (.button-loader)">
            <button className="button button-primary" aria-busy="true">
              <span className="button-loader" /> Сохранение…
            </button>
          </Demo>
        </Grid>
      </SubSection>

      <SubSection title="С иконкой">
        <Grid cols={3}>
          <Demo label="иконка + текст">
            <button className="button button-primary">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
              Добавить
            </button>
          </Demo>
          <Demo label="только иконка (px-2.5)">
            <button className="button button-outline px-2.5" aria-label="Поиск">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0" />
              </svg>
            </button>
          </Demo>
          <Demo label="danger с иконкой">
            <button className="button button-danger">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7" />
              </svg>
              Удалить
            </button>
          </Demo>
        </Grid>
      </SubSection>
    </section>
  );
}

/* ============================================================
   BADGES
   ============================================================ */
function BadgeSection() {
  return (
    <section className="space-y-10">
      <SectionTitle id="badge" title="Badge / Label" hint=".badge + .badge-{variant}" />

      <SubSection title="Статус заказа">
        <Grid cols={3}>
          <Demo label=".badge-new"><span className="badge badge-new">Новый</span></Demo>
          <Demo label=".badge-assembled"><span className="badge badge-assembled">Собран</span></Demo>
          <Demo label=".badge-approved"><span className="badge badge-approved">Согласован</span></Demo>
          <Demo label=".badge-delivery"><span className="badge badge-delivery">У курьера</span></Demo>
          <Demo label=".badge-completed"><span className="badge badge-completed">Доставлен</span></Demo>
          <Demo label=".badge-cancelled"><span className="badge badge-cancelled">Отменён</span></Demo>
        </Grid>
      </SubSection>

      <SubSection title="Статус оплаты">
        <Grid cols={3}>
          <Demo label=".badge-paid"><span className="badge badge-paid">Оплачен</span></Demo>
          <Demo label=".badge-partial"><span className="badge badge-partial">Частично оплачен</span></Demo>
          <Demo label=".badge-unpaid"><span className="badge badge-unpaid">Не оплачен</span></Demo>
        </Grid>
      </SubSection>

      <SubSection title="Нейтральные / Outline">
        <Grid cols={3}>
          <Demo label=".badge-neutral"><span className="badge badge-neutral">Доставка</span></Demo>
          <Demo label=".badge-neutral"><span className="badge badge-neutral">Самовывоз</span></Demo>
          <Demo label=".badge-outline"><span className="badge badge-outline">Букет</span></Demo>
        </Grid>
      </SubSection>

      <SubSection title="Размеры (.badge-{size})">
        <Grid cols={3}>
          <Demo label=".badge-sm"><span className="badge badge-new badge-sm">Small</span></Demo>
          <Demo label=".badge-md"><span className="badge badge-new badge-md">Medium</span></Demo>
          <Demo label=".badge-lg"><span className="badge badge-new badge-lg">Large</span></Demo>
        </Grid>
      </SubSection>

      <SubSection title="С точкой (.badge-dot)">
        <Grid cols={3}>
          <Demo label=".badge-dot .badge-completed"><span className="badge badge-completed badge-dot">Выдан</span></Demo>
          <Demo label=".badge-dot .badge-cancelled"><span className="badge badge-cancelled badge-dot">Отменён</span></Demo>
          <Demo label=".badge-dot .badge-delivery"><span className="badge badge-delivery badge-dot">Курьер в пути</span></Demo>
        </Grid>
      </SubSection>

      <SubSection title="С иконкой">
        <Grid cols={3}>
          <Demo label="иконка + текст">
            <span className="badge badge-paid">
              <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m5 12 4 4L19 6" />
              </svg>
              Оплачен
            </span>
          </Demo>
          <Demo label="время">
            <span className="badge badge-delivery">
              <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M12 6v6l4 2" />
              </svg>
              10:00–13:00
            </span>
          </Demo>
          <Demo label="камера">
            <span className="badge badge-neutral">
              <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 6h5l2-3h4l2 3h5v15H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8" />
              </svg>
              Фото
            </span>
          </Demo>
        </Grid>
      </SubSection>
    </section>
  );
}

/* ============================================================
   BADGE-COUNT
   ============================================================ */
function BadgeCountSection() {
  return (
    <section className="space-y-6">
      <SectionTitle id="count" title="Badge Count" hint=".badge-count" />

      <Grid cols={4}>
        <Demo label=".badge-count (3)">
          <span className="relative inline-flex">
            <svg className="h-6 w-6 text-text-secondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 3h2l3 12h11l3-8H6M9 20h.01M18 20h.01" />
            </svg>
            <span className="badge-count absolute -right-2 -top-1.5">3</span>
          </span>
        </Demo>
        <Demo label="99+">
          <span className="relative inline-flex">
            <svg className="h-6 w-6 text-text-secondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 3h2l3 12h11l3-8H6M9 20h.01M18 20h.01" />
            </svg>
            <span className="badge-count absolute -right-3 -top-1.5">99+</span>
          </span>
        </Demo>
        <Demo label="как бейдж"><span className="badge-count">5</span></Demo>
        <Demo label="как бейдж 12"><span className="badge-count">12</span></Demo>
      </Grid>
    </section>
  );
}

/* ============================================================
   INPUTS
   ============================================================ */
function InputSection() {
  return (
    <section className="space-y-10">
      <SectionTitle id="input" title="Input / Textarea / Select" hint=".field + .input + .input-{state}" />

      <SubSection title="Input · состояния">
        <Grid cols={3}>
          <Demo label=".input (default)">
            <label className="field w-full">
              <span className="field-label">Имя заказчика</span>
              <input className="input" placeholder="Введите имя" />
            </label>
          </Demo>
          <Demo label=".input (filled)">
            <label className="field w-full">
              <span className="field-label">Телефон</span>
              <input className="input" type="tel" defaultValue="+7 (900) 000-00-00" />
            </label>
          </Demo>
          <Demo label=".input + .input-error">
            <label className="field w-full">
              <span className="field-label">Стоимость</span>
              <input className="input input-error" placeholder="0" />
              <small className="field-error">Обязательное поле</small>
            </label>
          </Demo>
          <Demo label=".input:disabled">
            <label className="field w-full">
              <span className="field-label">Номер заказа</span>
              <input className="input" defaultValue="№1045" disabled />
            </label>
          </Demo>
          <Demo label=".input + hint">
            <label className="field w-full">
              <span className="field-label">Email</span>
              <input className="input" type="email" placeholder="mail@example.com" />
              <small className="field-hint">Для отправки чека</small>
            </label>
          </Demo>
          <Demo label=".input (password)">
            <label className="field w-full">
              <span className="field-label">Пароль</span>
              <input className="input" type="password" defaultValue="example" />
            </label>
          </Demo>
        </Grid>
      </SubSection>

      <SubSection title="Input Group · иконка и addon">
        <Grid cols={3}>
          <Demo label=".input-group + иконка">
            <label className="field w-full">
              <span className="field-label">Поиск</span>
              <span className="input-group">
                <span className="input-group-icon">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0" />
                  </svg>
                </span>
                <input className="input" type="search" placeholder="Найти заказ" />
              </span>
            </label>
          </Demo>
          <Demo label=".input-group + addon (шт.)">
            <label className="field w-full">
              <span className="field-label">Количество</span>
              <span className="input-group">
                <input className="input" type="number" defaultValue={25} />
                <span className="input-group-addon">шт.</span>
              </span>
            </label>
          </Demo>
          <Demo label=".input-group + addon (₽)">
            <label className="field w-full">
              <span className="field-label">Стоимость</span>
              <span className="input-group">
                <input className="input" type="number" defaultValue={4000} />
                <span className="input-group-addon">₽</span>
              </span>
            </label>
          </Demo>
          <Demo label=".input-group-error">
            <label className="field w-full">
              <span className="field-label">Телефон</span>
              <span className="input-group input-group-error">
                <input className="input" type="tel" defaultValue="+7 900" />
              </span>
              <small className="field-error">Неверный формат</small>
            </label>
          </Demo>
          <Demo label=".input-group-disabled">
            <label className="field w-full">
              <span className="field-label">Артикул</span>
              <span className="input-group input-group-disabled">
                <input className="input" defaultValue="R-1045" disabled />
              </span>
            </label>
          </Demo>
        </Grid>
      </SubSection>

      <SubSection title="Размеры (.input-{size})">
        <Grid cols={3}>
          <Demo label=".input-sm">
            <label className="field w-full">
              <span className="field-label">Small</span>
              <input className="input input-sm" placeholder="sm" />
            </label>
          </Demo>
          <Demo label=".input-md">
            <label className="field w-full">
              <span className="field-label">Medium</span>
              <input className="input input-md" placeholder="md" />
            </label>
          </Demo>
          <Demo label=".input-lg">
            <label className="field w-full">
              <span className="field-label">Large</span>
              <input className="input input-lg" placeholder="lg" />
            </label>
          </Demo>
        </Grid>
      </SubSection>

      <SubSection title="Textarea">
        <Grid cols={2}>
          <Demo label=".input.input-textarea">
            <label className="field w-full">
              <span className="field-label">Комментарий</span>
              <textarea className="input input-textarea" placeholder="Пожелания клиента" rows={4} />
            </label>
          </Demo>
          <Demo label="textarea + error">
            <label className="field w-full">
              <span className="field-label">Комментарий</span>
              <textarea className="input input-textarea input-error" placeholder="Пожелания клиента" rows={4} />
              <small className="field-error">Обязательное поле</small>
            </label>
          </Demo>
        </Grid>
      </SubSection>

      <SubSection title="Select (нативный)">
        <Grid cols={2}>
          <Demo label=".input.input-select">
            <label className="field w-full">
              <span className="field-label">Статус заказа</span>
              <select className="input input-select" defaultValue="new">
                <option value="new">Новый</option>
                <option value="assembled">Собран</option>
                <option value="approved">Согласован</option>
                <option value="delivery">У курьера</option>
                <option value="completed">Доставлен</option>
                <option value="cancelled">Отменён</option>
              </select>
            </label>
          </Demo>
          <Demo label="select + error">
            <label className="field w-full">
              <span className="field-label">Источник</span>
              <select className="input input-select input-error" defaultValue="">
                <option value="" disabled>Выберите источник</option>
                <option value="site">Сайт</option>
                <option value="instagram">Instagram</option>
                <option value="telegram">Telegram</option>
              </select>
              <small className="field-error">Обязательное поле</small>
            </label>
          </Demo>
        </Grid>
      </SubSection>
    </section>
  );
}

/* ============================================================
   Хелперы
   ============================================================ */
function SectionTitle({ id, title, hint }: { id: string; title: string; hint: string }) {
  return (
    <div className="border-b border-border pb-3">
      <h2 id={id} className="text-xl font-semibold text-text-primary">{title}</h2>
      <p className="mt-1 font-mono text-xs text-text-secondary">{hint}</p>
    </div>
  );
}

function SubSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-text-secondary">{title}</h3>
      {children}
    </div>
  );
}

function Grid({ cols, children }: { cols: 2 | 3 | 4; children: React.ReactNode }) {
  const map = {
    2: 'sm:grid-cols-2',
    3: 'sm:grid-cols-2 lg:grid-cols-3',
    4: 'sm:grid-cols-2 lg:grid-cols-4',
  };
  return <div className={`grid gap-4 ${map[cols]}`}>{children}</div>;
}

function Demo({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface/40 p-4">
      <code className="text-[11px] font-medium text-text-secondary">{label}</code>
      <div className="flex flex-1 items-center">{children}</div>
    </div>
  );
}