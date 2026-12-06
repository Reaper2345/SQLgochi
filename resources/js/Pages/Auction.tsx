import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import GameLayout from '../Layouts/GameLayout';
import type { SharedProps } from '../types';
import { formatYuan } from '../lib/utils';
import { itemTypeLabel, localizeSubtitle, rarityLabel } from '../lib/translations';

interface Bid {
    name: string;
    amount: number;
}

interface Lot {
    id: number;
    item_type: 'pet' | 'skin';
    price: number;
    starting_price: number;
    item_rarity: string;
    min_start: number;
    max_price?: number;
    min_next_bid: number;
    bid_count: number;
    is_leader: boolean;
    can_cancel: boolean;
    ends_at: string | null;
    bids: Bid[];
    seller_id: number;
    seller_name: string;
    is_mine: boolean;
    name: string;
    subtitle: string;
    accent: string | null;
}

interface SellableItem {
    value: string;
    label: string;
    accent?: string;
    rarity: string;
    min_start: number;
    max_price?: number;
}

interface AuctionProps {
    lots: {
        data: Lot[];
        links: Array<{ url: string | null; label: string; active: boolean }>;
    };
    myLots: Lot[];
    sellable: SellableItem[];
    balance: number;
}

function timeLeft(endsAt: string | null, now: number): string {
    if (!endsAt) return 'без срока';
    const diff = new Date(endsAt).getTime() - now;
    if (diff <= 0) return 'завершается';

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days} д ${hours % 24} ч`;
    if (hours > 0) return `${hours} ч ${minutes % 60} мин`;

    return `${minutes} мин`;
}

export default function Auction({ lots, myLots, sellable, balance }: AuctionProps) {
    const { flash } = usePage<SharedProps>().props;
    const [now, setNow] = useState(() => Date.now());
    const [item, setItem] = useState(sellable[0]?.value ?? '');
    const [price, setPrice] = useState(String(sellable[0]?.min_start ?? 500));
    const { errors } = usePage<SharedProps>().props;
    const [bids, setBids] = useState<Record<number, string>>({});
    const [typeFilter, setTypeFilter] = useState<'all' | 'pet' | 'skin'>('all');
    const [rarityFilter, setRarityFilter] = useState('all');

    const visibleLots = lots.data.filter(
        (lot) =>
            (typeFilter === 'all' || lot.item_type === typeFilter) &&
            (rarityFilter === 'all' || lot.item_rarity === rarityFilter),
    );

    const selected = sellable.find((row) => row.value === item);
    const minStart = selected?.min_start ?? 100;
    const maxPrice = selected?.max_price ?? minStart * 3;

    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 30000);

        return () => window.clearInterval(timer);
    }, []);

    const submitLot = (event: React.FormEvent) => {
        event.preventDefault();
        const [type, id] = item.split(':');

        router.post(
            '/auction',
            { item_type: type, item_id: Number(id), price: Number(price) },
            { preserveScroll: true },
        );
    };

    const placeBid = (lot: Lot) => {
        const amount = Number(bids[lot.id] ?? lot.min_next_bid);
        router.post(`/auction/${lot.id}/bid`, { amount }, { preserveScroll: true });
    };

    return (
        <GameLayout
            title="Аукцион"
            eyebrow="Торговая площадка"
            subtitle="Продавец задаёт стартовую цену, дальше побеждает лучшая ставка. Ставки принимаются до конца срока лота."
            actions={
                <div className="flex items-center gap-2">
                <Link href="/auction/history" className="btn-ghost px-3 py-2 text-xs">
                    История
                </Link>
                <span className="rounded-xl border border-[#c9a961]/20 bg-[#c9a961]/[0.07] px-3 py-2 font-sans text-xs text-[#e0cb96]">
                    {formatYuan(balance)}
                </span>
                </div>
            }
        >
            <Head title="Аукцион" />

            {Object.keys(errors).length > 0 && (
                <div className="mb-4 rounded-xl border border-[#c98f87]/25 bg-[#c98f87]/[0.07] px-4 py-3 text-sm text-rose-100">
                    {Object.values(errors).map((message, index) => (
                        <p key={index}>{message}</p>
                    ))}
                </div>
            )}

            {flash.success && (
                <div className="mb-4 rounded-xl border border-[#c9a961]/30 bg-[#c9a961]/[0.08] px-4 py-3 text-sm text-[#e0cb96]">
                    {flash.success}
                </div>
            )}
            {flash.error && (
                <div className="mb-4 rounded-xl border border-[#c98f87]/35 bg-[#c98f87]/[0.10] px-4 py-3 text-sm text-rose-200">
                    {flash.error}
                </div>
            )}

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">
                <section className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            value={typeFilter}
                            onChange={(event) => setTypeFilter(event.target.value as typeof typeFilter)}
                            className="field-input min-h-[40px] w-auto py-2 text-xs"
                            aria-label="Фильтр по типу"
                        >
                            <option value="all">Все предметы</option>
                            <option value="pet">Питомцы</option>
                            <option value="skin">Скины</option>
                        </select>
                        <select
                            value={rarityFilter}
                            onChange={(event) => setRarityFilter(event.target.value)}
                            className="field-input min-h-[40px] w-auto py-2 text-xs"
                            aria-label="Фильтр по редкости"
                        >
                            <option value="all">Любая редкость</option>
                            <option value="common">Обычные</option>
                            <option value="rare">Редкие</option>
                            <option value="epic">Эпические</option>
                            <option value="legendary">Легендарные</option>
                        </select>
                        <span className="font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">
                            лотов: {visibleLots.length}
                        </span>
                    </div>

                    {lots.data.length === 0 && (
                        <div className="panel px-6 py-16 text-center">
                            <h2 className="text-lg font-semibold text-white">На торгах пока нет лотов.</h2>
                            <p className="mx-auto mt-2 max-w-md text-sm text-neutral-500">
                                Будьте первым — выставьте питомца или скин в панели справа.
                            </p>
                        </div>
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                        {visibleLots.map((lot) => (
                            <article key={lot.id} className="panel flex flex-col p-5">
                                <div className="flex items-start justify-between gap-2">
                                    <span
                                        className={`rounded border px-1.5 py-0.5 font-sans text-[12px] uppercase tracking-[0.12em] ${
                                            lot.item_type === 'pet'
                                                ? 'border-[#c9a961]/25 bg-[#c9a961]/[0.08] text-[#e0cb96]'
                                                : 'border-[#b8a9c9]/25 bg-[#b8a9c9]/[0.08] text-[#cfc3dd]'
                                        }`}
                                    >
                                        {itemTypeLabel(lot.item_type)}
                                    </span>
                                    <span className="flex items-center gap-2 font-sans text-xs text-[#e0cb96]">
                                        <span className="rounded border border-white/10 px-1.5 py-0.5 text-[12px] uppercase tracking-[0.1em] text-neutral-400">
                                            {lot.item_rarity}
                                        </span>
                                        {formatYuan(lot.price)}
                                    </span>
                                </div>

                                <div className="mt-3 flex items-center gap-3">
                                    <span
                                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-lg"
                                        style={lot.accent ? { background: `${lot.accent}22` } : undefined}
                                    >
                                        {lot.item_type === 'pet' ? '🐾' : '👕'}
                                    </span>
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold text-white">{lot.name}</p>
                                        <p className="mt-0.5 truncate font-sans text-[12px] uppercase tracking-[0.1em] text-neutral-500">
                                            {localizeSubtitle(lot.subtitle)}
                                        </p>
                                    </div>
                                </div>

                                <p className="mt-3 truncate text-[12.5px] text-neutral-500">
                                    Продавец: <span className="text-neutral-400">{lot.seller_name}</span>
                                </p>

                                <div className="mt-3 grid grid-cols-[1.5fr_1fr_1fr] gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 font-sans text-[12px] text-neutral-500">
                                    <span>
                                        старт
                                        <br />
                                        <span className="whitespace-nowrap text-neutral-300">
                                            от {formatYuan(lot.min_start)}
                                            {lot.max_price ? ` · до ${formatYuan(lot.max_price)}` : ''}
                                        </span>
                                    </span>
                                    <span>
                                        ставок
                                        <br />
                                        <span className="text-neutral-300">{lot.bid_count}</span>
                                    </span>
                                    <span>
                                        осталось
                                        <br />
                                        <span className="text-neutral-300">{timeLeft(lot.ends_at, now)}</span>
                                    </span>
                                </div>

                                {lot.bids.length > 0 && (
                                    <ul className="mt-3 space-y-1 font-sans text-[12px] text-neutral-500">
                                        {lot.bids.map((bid, index) => (
                                            <li key={index} className="flex justify-between gap-2">
                                                <span className="truncate">{bid.name}</span>
                                                <span className="text-neutral-300">{formatYuan(bid.amount)}</span>
                                            </li>
                                        ))}
                                    </ul>
                                )}

                                <div className="mt-4 border-t border-white/[0.06] pt-3">
                                    {lot.is_mine ? (
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-500">
                                                {lot.bid_count > 0 ? 'есть ставки' : 'ставок нет'}
                                            </span>
                                            {lot.can_cancel && (
                                                <button
                                                    type="button"
                                                    onClick={() => router.delete(`/auction/${lot.id}`, { preserveScroll: true })}
                                                    className="btn-quiet min-h-[36px] rounded-lg px-3 py-2 text-xs text-neutral-400 hover:text-rose-300"
                                                >
                                                    Снять
                                                </button>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="flex flex-wrap items-center gap-2">
                                            <div className="min-w-0 flex-1">
                                                <input
                                                    type="number"
                                                    min={lot.min_next_bid}
                                                    step="1"
                                                    value={bids[lot.id] ?? String(lot.min_next_bid)}
                                                    onChange={(event) =>
                                                        setBids((current) => ({ ...current, [lot.id]: event.target.value }))
                                                    }
                                                    className="field-input py-1.5 text-xs"
                                                    aria-label={`Ставка для ${lot.name}`}
                                                />
                                                <p className="mt-1 font-sans text-[12px] text-neutral-600">
                                                    минимум {formatYuan(lot.min_next_bid)}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => placeBid(lot)}
                                                className="btn-primary px-3 py-2 text-xs"
                                            >
                                                Сделать ставку
                                            </button>
                                        </div>
                                    )}
                                    {lot.is_leader && (
                                        <p className="mt-2 font-sans text-[12px] uppercase tracking-[0.12em] text-[#9caf8e]">
                                            вы лидируете
                                        </p>
                                    )}
                                </div>
                            </article>
                        ))}
                    </div>
                </section>

                <div className="space-y-5">
                    <section className="panel p-5">
                        <p className="mono-label">Выставить лот</p>
                        <p className="mt-2 text-xs leading-relaxed text-neutral-500">
                            Стартовая цена фиксируется при публикации. Купить дешевле старта нельзя — только ставки.
                        </p>

                        {sellable.length === 0 ? (
                            <p className="mt-3 text-xs leading-relaxed text-neutral-500">
                                Нечего продавать: нужен питомец не в активном слоте или скин без экипировки.
                            </p>
                        ) : (
                            <form onSubmit={submitLot} className="mt-4 space-y-3">
                                <div>
                                    <label htmlFor="lot-item" className="field-label">
                                        Предмет
                                    </label>
                                    <select
                                        id="lot-item"
                                        value={item}
                                        onChange={(event) => {
                                            setItem(event.target.value);
                                            const next = sellable.find((row) => row.value === event.target.value);
                                            if (next) setPrice(String(next.min_start));
                                        }}
                                        className="field-input"
                                    >
                                        {sellable.map((row) => (
                                            <option key={row.value} value={row.value}>
                                                {row.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label htmlFor="lot-price" className="field-label">
                                        Стартовая цена, ¥
                                    </label>
                                    <input
                                        id="lot-price"
                                        type="number"
                                        min={minStart}
                                        step="1"
                                        max={maxPrice}
                                value={price}
                                        onChange={(event) => setPrice(event.target.value)}
                                        className="field-input"
                                    />
                                </div>

                                <p className="font-sans text-[12px] text-neutral-500">
                                    Минимум для этой редкости — {formatYuan(minStart)}.
                                </p>

                                <button type="submit" className="btn-primary w-full py-2 text-xs">
                                    Выставить лот
                                </button>
                            </form>
                        )}
                    </section>

                    <section className="panel p-5">
                        <div className="flex items-center justify-between">
                            <p className="mono-label">Мои лоты</p>
                            <span className="font-sans text-[12px] uppercase tracking-[0.14em] text-neutral-600">
                                {myLots.length} активных
                            </span>
                        </div>

                        {myLots.length === 0 ? (
                            <p className="mt-3 text-xs text-neutral-500">Активных лотов нет.</p>
                        ) : (
                            <ul className="mt-3 space-y-2">
                                {myLots.map((lot) => (
                                    <li
                                        key={lot.id}
                                        className="flex items-center gap-3 rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-xs text-white">{lot.name}</p>
                                            <p className="mt-0.5 font-sans text-[12px] text-neutral-500">
                                                {formatYuan(lot.price)} · ставок: {lot.bid_count}
                                            </p>
                                        </div>
                                        {lot.can_cancel ? (
                                            <button
                                                type="button"
                                                onClick={() => router.delete(`/auction/${lot.id}`, { preserveScroll: true })}
                                                className="shrink-0 rounded px-2 py-1.5 font-sans text-[12px] text-neutral-500 hover:text-rose-300"
                                            >
                                                Снять
                                            </button>
                                        ) : (
                                            <span className="shrink-0 font-sans text-[12px] uppercase tracking-[0.1em] text-[#9caf8e]">
                                                идут ставки
                                            </span>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    <section className="panel p-5">
                        <p className="mono-label">Правила</p>
                        <ul className="mt-3 space-y-2 text-[12.5px] leading-relaxed text-neutral-500">
                            <li>· Стартовая цена назначается продавцом и не может быть снижена.</li>
                            <li>· Следующая ставка — минимум +10% (не меньше 100 ¥).</li>
                            <li>· Комиссия — 5% с продавца, плюс 30% с суммы выше рыночной цены.</li>
                            <li>· Торговать могут только игроки, сдавшие хотя бы один заказ.</li>
                            <li>· Цена ограничена рынком: не выше тройной стоимости предмета.</li>
                            <li>· Ставки в последние 2 минуты продлевают лот.</li>
                            <li>· В конце срока победитель получает предмет, продавец — юани.</li>
                            <li>· Снять лот можно только пока ставок нет.</li>
                        </ul>

                        <a href="/rules" className="mt-3 inline-block font-sans text-[12px] text-[#e0cb96] hover:underline">
                            Полные правила →
                        </a>
                    </section>
                </div>
            </div>
        </GameLayout>
    );
}
