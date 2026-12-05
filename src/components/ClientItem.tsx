// src/components/ClientItem.tsx
import { ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router';

export interface Client {
    id: string;
    name: string;
    isRegular: boolean;
    source: string;
    ordersCount: number;
    totalSpent: number;
}

export function ClientItem({ client }: { client: Client }) {
    // Берем первую букву имени для аватара
    const navigate = useNavigate();
    const initial = client.name.charAt(0).toUpperCase();

    return (
        <div className="flex items-center gap-3 py-3 first:pt-4 last:pb-4 "onClick={()=>navigate("/client")}>
            {/* Аватар */}
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand text-heading-3 font-semibold">
                {initial}
            </div>

            {/* Информация */}
            <div className="flex flex-1 flex-col gap-0.5">
                <div className="flex items-center gap-2">
                    <span className="text-body-md font-semibold text-text-primary">
                        {client.name}
                    </span>
                    {client.isRegular && (
                        <span className="badge bg-brand-light text-brand text-[10px] px-2 py-0.5 rounded-full">
                            Постоянный клиент
                        </span>
                    )}
                </div>
                <div className="text-body-sm text-text-secondary">
                    {client.source} · {client.ordersCount} {client.ordersCount === 1 ? 'заказ' : client.ordersCount < 5 ? 'заказа' : 'заказов'}
                </div>
            </div>

            {/* Сумма и шеврон */}
            <div className="flex items-center gap-2 shrink-0">
                <span className="text-body-md font-semibold text-text-primary">
                    {client.totalSpent.toLocaleString('ru-RU')} ₽
                </span>
                <ChevronRight className="h-5 w-5 text-text-tertiary" />
            </div>
        </div>
    );
}