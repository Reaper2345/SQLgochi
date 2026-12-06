import { Head, Link } from '@inertiajs/react';
import GameLayout from '../Layouts/GameLayout';
import { formatYuan } from '../lib/utils';

interface Trade {
    id: number;
    name: string;
    item_type: string;
    rarity: string;
    price: number;
    role: 'sold' | 'bought';
    counterparty: string;
    occurred_at: string | null;
}

interface Bid {
    id: number;
    amount: number;
    name: string;
    lot_status: string;
    created_at: string | null;
}

const LOT_STATUS: Record<string, string> = {
    active: 'активен',
    sold: 'продан',
    cancelled: 'отменён',
};

const RARITY: Record<string, string> = {
    common: 'обычный',
    rare: 'редкий',
    epic: 'эпический',
    legendary: 'легендарный',
};

function formatDate(value: string | null): string {
    return value
        ? new Date(value).toLocaleString('ru-RU', {
              day: '2-digit',
              month: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
          })
        : '—';
}

export default function AuctionHistory({ trades, bids }: { trades: Trade[]; bids: Bid[] }) {
    const spent = trades.filter((trade) => trade.role === 'bought').reduce((sum, trade) => sum + trade.price, 0);
    const earned = trades.filter((trade) => trade.role === 'sold').reduce((sum, trade) => sum + trade.price, 0);

    return (
        <GameLayout
            title="История аукциона"
            eyebrow="Торговая площадка"
            subtitle="Проданные и купленные лоты, а также все ваши ставки."
            actions={
                <div className="flex items-center gap-2">
                    <span className="rounded-full border border-[#9caf8e]/25 bg-[#9caf8e]/[0.07] px-3 py-1.5 font-sans text-[12px] text-[#b3c4a6]">
                        заработано: {formatYuan(earned)}
                    </span>
                    <span className="rounded-full border border-[#c98f87]/25 bg-[#c98f87]/[0.07] px-3 py-1.5 font-sans text-[12px] text-[#e0a8a2]">
                        потрачено: {formatYuan(spent)}
                    </span>
                    <Link href="/auction" className="btn-ghost px-3 py-2 text-xs">
                        К лотам
                    </Link>
                </div>
            }
        >
            <Head title="История аукциона" />

            <div className="grid gap-5 lg:grid-cols-2">
                <section className="panel overflow-hidden">
                    <div className="panel-header">
                        <span className="mono-label">Сделки</span>
                        <span className="font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">
                            {trades.length} закрытых
                        </span>
                    </div>

                    {trades.length === 0 ? (
                        <p className="px-5 py-10 text-center text-sm text-neutral-500">
                            Здесь появятся купленные и проданные лоты.
                        </p>
                    ) : (
                        <ul className="divide-y divide-white/[0.05]">
                            {trades.map((trade) => (
                                <li key={trade.id} className="flex items-center justify-between gap-3 px-5 py-3">
                                    <div className="min-w-0">
                                        <p className="truncate text-xs font-medium text-white">{trade.name}</p>
                                        <p className="mt-0.5 font-sans text-[12px] uppercase tracking-[0.1em] text-neutral-600">
                                            {trade.item_type === 'pet' ? 'питомец' : 'скин'} · {RARITY[trade.rarity] ?? trade.rarity} · {formatDate(trade.occurred_at)}
                                        </p>
                                    </div>
                                    <div className="shrink-0 text-right">
                                        <p className={`font-sans text-xs ${trade.role === 'sold' ? 'text-[#b3c4a6]' : 'text-[#e0a8a2]'}`}>
                                            {trade.role === 'sold' ? '+' : '−'}
                                            {formatYuan(trade.price)}
                                        </p>
                                        <p className="mt-0.5 font-sans text-[12px] text-neutral-600">
                                            {trade.role === 'sold' ? 'покупатель: ' : 'продавец: '}
                                            {trade.counterparty}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section className="panel overflow-hidden">
                    <div className="panel-header">
                        <span className="mono-label">Ваши ставки</span>
                        <span className="font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">
                            {bids.length} ставок
                        </span>
                    </div>

                    {bids.length === 0 ? (
                        <p className="px-5 py-10 text-center text-sm text-neutral-500">
                            Вы ещё не делали ставок. Загляните на аукцион.
                        </p>
                    ) : (
                        <ul className="divide-y divide-white/[0.05]">
                            {bids.map((bid) => (
                                <li key={bid.id} className="flex items-center justify-between gap-3 px-5 py-3">
                                    <div className="min-w-0">
                                        <p className="truncate text-xs font-medium text-white">{bid.name}</p>
                                        <p className="mt-0.5 font-sans text-[12px] uppercase tracking-[0.1em] text-neutral-600">
                                            {formatDate(bid.created_at)} · {LOT_STATUS[bid.lot_status] ?? bid.lot_status}
                                        </p>
                                    </div>
                                    <span className="shrink-0 font-sans text-xs text-[#e0cb96]">
                                        {formatYuan(bid.amount)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </GameLayout>
    );
}
