// src/pages/ClientDetailPage.tsx
import {
  ChevronLeft,
  Pencil,
  Phone,
  Send,
  Copy,
  ExternalLink,
  Plus,
  Gift,
  Heart,
  Flower2,
  ShoppingBag,
  ChevronRight,
  SquareLetterO,
} from 'lucide-react';
import { useNavigate } from 'react-router';

// Демо-данные клиента
const MOCK_CLIENT = {
  name: 'Анна Иванова',
  initials: 'АИ',
  isRegular: true,
  joinedDate: '14 февраля 2025',
  stats: {
    totalOrders: 12,
    totalSpent: 58400,
    averageCheck: 4867,
    lastOrder: '30 ноября',
  },
  contacts: [
    { type: 'phone', value: '+7 (900) 000-00-00' },
    { type: 'instagram', value: '@anna_example', extra: 'Аккаунт магазина №2' },
    { type: 'telegram', value: 'Telegram' },
  ],
  dates: [
    { id: '1', date: '12 декабря', desc: 'День рождения мамы', icon: Gift },
    { id: '2', date: '18 июня', desc: 'Годовщина свадьбы', icon: Heart },
    { id: '3', date: '8 марта', desc: 'Международный женский день', icon: Flower2 },
  ],
  preferences: 'Любит нежные букеты, пионовидные розы и эустому. Предпочитает светлую упаковку. Не любит лилии.',
};

export function ClientDetailPage() {
  const navigate = useNavigate();
  const client = MOCK_CLIENT;

  return (
    <main className="mx-auto max-w-md p-5 pb-24 flex flex-col gap-6">
      {/* ================= Header ================= */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="p-1 -ml-1 text-text-primary hover:bg-surface rounded-full transition-colors"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <h1 className="text-heading-3 text-text-primary">Карточка клиента</h1>
        </div>
        <button className="p-1 text-text-primary hover:bg-surface rounded-full transition-colors">
          <Pencil className="h-5 w-5" />
        </button>
      </header>

      {/* ================= Profile ================= */}
      <section className="flex items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand text-heading-1 font-semibold">
          {client.initials}
        </div>
        <div className="flex flex-col items-start gap-1">
          <h2 className="text-heading-2 text-text-primary tracking-tight">{client.name}</h2>
          <span className="badge bg-brand-light text-brand text-[10px] px-2 py-0.5 rounded-full">
            Постоянный клиент
          </span>
          <span className="text-body-sm text-text-secondary">
            С нами с {client.joinedDate}
          </span>
        </div>
      </section>

      {/* ================= Stats ================= */}
      <section className="bg-brand-light rounded-2xl p-4 grid grid-cols-2 gap-y-4">
        <div className="flex flex-col gap-0.5 border-r border-brand-secondary/20 pr-2">
          <span className="text-body-sm text-text-secondary">Всего заказов</span>
          <span className="text-heading-2 text-text-primary">{client.stats.totalOrders}</span>
        </div>
        <div className="flex flex-col gap-0.5 pl-4">
          <span className="text-body-sm text-text-secondary">Сумма покупок</span>
          <span className="text-heading-2 text-text-primary">
            {client.stats.totalSpent.toLocaleString('ru-RU')} ₽
          </span>
        </div>
        <div className="flex flex-col gap-0.5 border-r border-brand-secondary/20 pr-2">
          <span className="text-body-sm text-text-secondary">Средний чек</span>
          <span className="text-heading-2 text-text-primary">
            {client.stats.averageCheck.toLocaleString('ru-RU')} ₽
          </span>
        </div>
        <div className="flex flex-col gap-0.5 pl-4">
          <span className="text-body-sm text-text-secondary">Последний заказ</span>
          <span className="text-heading-2 text-text-primary">{client.stats.lastOrder}</span>
        </div>
      </section>

      {/* ================= Contacts ================= */}
      <section className="flex flex-col gap-3">
        <h2 className="text-heading-3 text-text-primary">Контактные данные</h2>
        <div className="frame flex flex-col">
          {client.contacts.map((contact, i) => (
            <div
              key={i}
              className="flex items-center justify-between py-3 first:pt-4 last:pb-4"
            >
              <div className="flex items-center gap-3">
                {contact.type === 'phone' && <Phone className="h-5 w-5 text-brand" />}
                {contact.type === 'instagram' && <SquareLetterO className="h-5 w-5 text-brand" />}
                {contact.type === 'telegram' && <Send className="h-5 w-5 text-brand" />}
                
                <div className="flex flex-col">
                  <span className="text-body-md text-text-primary">{contact.value}</span>
                  {contact.extra && (
                    <span className="text-body-sm text-text-secondary">{contact.extra}</span>
                  )}
                </div>
              </div>
              
              <button className="p-1.5 text-text-tertiary hover:text-text-primary transition-colors rounded-lg">
                {contact.type === 'phone' ? (
                  <Copy className="h-4 w-4" />
                ) : (
                  <ExternalLink className="h-4 w-4" />
                )}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* ================= Important Dates ================= */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-heading-3 text-text-primary">Важные даты</h2>
          <button className="flex items-center gap-1 text-body-sm font-medium text-brand hover:opacity-80 transition-opacity">
            <Plus className="h-4 w-4" />
            Добавить дату
          </button>
        </div>
        
        <div className="frame flex flex-col">
          {client.dates.map((date) => {
            const Icon = date.icon;
            return (
              <div
                key={date.id}
                className="flex items-center justify-between py-3 first:pt-4 last:pb-4"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-light text-brand">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-body-md font-semibold text-text-primary">{date.date}</span>
                    <span className="text-body-sm text-text-secondary">{date.desc}</span>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-text-tertiary" />
              </div>
            );
          })}
        </div>
      </section>

      {/* ================= Preferences ================= */}
      <section className="flex flex-col gap-3">
        <h2 className="text-heading-3 text-text-primary">Предпочтения клиента</h2>
        <div className="bg-surface rounded-xl p-4 flex gap-3 text-body-md">
          <Heart className="h-5 w-5 shrink-0 text-text-secondary mt-0.5" />
          <p className="text-text-primary leading-relaxed">
            {client.preferences}
          </p>
        </div>
      </section>

      {/* ================= Action Button ================= */}
      <div className="mt-2">
        <button className="button button-primary w-full py-4 rounded-xl text-button">
          <ShoppingBag className="h-5 w-5" />
          Создать заказ
        </button>
      </div>
    </main>
  );
}