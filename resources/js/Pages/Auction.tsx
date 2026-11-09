import { Head, router, useForm } from '@inertiajs/react';
import GameLayout from '../Layouts/GameLayout';
import { formatYuan } from '../lib/utils';

interface Lot {
    id: number;
    item_type: 'pet' | 'skin';
    price: number;
    seller_id: number;
    seller_name: string;
    is_mine: boolean;
    name: string;
    subtitle: string;
    accent: string | null;
    created_at: string | null;
}

interface SellableItem {
    value: string;
    label: string;
    accent?: string;
}

interface PaginatedLots {
    data: Lot[];
    current_page: number;
    last_page: number;
    total: number;
    links: Array<{ url: string | null; label: string; active: boolean }>;
}

interface AuctionProps {
    lots: PaginatedLots;
    myLots: Lot[];
    sellable: SellableItem[];
    balance: number;
}

export default function Auction({ lots, myLots, sellable, balance }: AuctionProps) {
    const { data, setData, processing, errors, reset } = useForm({
        item: sellable[0]?.value ?? '',
        price: 100 as number | string,
    });

    const submit = (event: React.FormEvent) => {
        event.preventDefault();

        const [itemType, itemId] = String(data.item).split(':');

        if (!itemType || !itemId) {
            return;
        }

        router.post(
            '/auction',
            {
                item_type: itemType,
                item_id: Number(itemId),
                price: data.price,
            },
            {
                preserveScroll: true,
                onSuccess: () => reset('price'),
            },
        );
    };

    const buy = (lot: Lot) => router.post(`/auction/${lot.id}/buy`, {}, { preserveScroll: true });
    const cancel = (lot: Lot) => router.delete(`/auction/${lot.id}`, { preserveScroll: true });

    return (
        <GameLayout
            title="Auction"
            eyebrow="Trading floor"
            subtitle="Pets and skins, traded between architects. The seller sets the price — you bring the Yuan."
            actions={
                <span className="rounded-xl border border-amber-300/20 bg-amber-300/[0.07] px-3 py-2 font-mono text-xs text-amber-200">
                    {formatYuan(balance)}
                </span>
            }
        >
            <Head title="Auction" />

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">
                <section className="space-y-4">
                    {lots.data.length === 0 && (
                        <div className="panel px-6 py-16 text-center">
                            <h2 className="text-lg font-semibold text-white">No lots on the block.</h2>
                            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                                Be the first — list a pet or a skin from the panel on the right.
                            </p>
                        </div>
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                        {lots.data.map((lot) => (
                            <article key={lot.id} className="panel flex flex-col p-5">
                                <div className="flex items-start justify-between gap-2">
                                    <span
                                        className={`rounded border px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.12em] ${
                                            lot.item_type === 'pet'
                                                ? 'border-cyan-300/25 bg-cyan-300/[0.08] text-cyan-200'
                                                : 'border-violet-300/25 bg-violet-300/[0.08] text-violet-200'
                                        }`}
                                    >
                                        {lot.item_type}
                                    </span>
                                    <span className="font-mono text-xs text-amber-200">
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
                                        <p className="truncate text-sm font-semibold text-white">
                                            {lot.name}
                                        </p>
                                        <p className="mt-0.5 truncate font-mono text-[9.5px] uppercase tracking-[0.1em] text-slate-500">
                                            {lot.subtitle}
                                        </p>
                                    </div>
                                </div>

                                <p className="mt-3 truncate text-[11px] text-slate-500">
                                    Продавец:{' '}
                                    <span className="text-slate-400">{lot.seller_name}</span>
                                    {lot.is_mine && <span className="ml-1 text-cyan-300">(вы)</span>}
                                </p>

                                <div className="mt-4 border-t border-white/[0.06] pt-3">
                                    <button
                                        type="button"
                                        onClick={() => buy(lot)}
                                        disabled={lot.is_mine}
                                        className="btn-primary w-full py-2 text-xs"
                                    >
                                        {lot.is_mine ? 'Ваш лот' : 'Купить'}
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>

                    {lots.last_page > 1 && (
                        <nav className="flex flex-wrap items-center gap-1">
                            {lots.links.map((link, index) => (
                                <button
                                    key={`${link.label}-${index}`}
                                    type="button"
                                    disabled={!link.url || link.active}
                                    onClick={() => link.url && router.get(link.url, {}, { preserveScroll: true })}
                                    className={`rounded-md border px-2.5 py-1 font-mono text-[10px] transition ${
                                        link.active
                                            ? 'border-cyan-300/40 bg-cyan-300/10 text-cyan-200'
                                            : 'border-white/10 bg-white/[0.02] text-slate-500 hover:text-slate-300'
                                    }`}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            ))}
                        </nav>
                    )}
                </section>

                <div className="space-y-5">
                    <section className="panel p-5">
                        <p className="mono-label">Sell an item</p>

                        {sellable.length === 0 ? (
                            <p className="mt-3 text-xs leading-relaxed text-slate-500">
                                Нечего продавать: нужен питомец не в активном слоте или скин без
                                экипировки.
                            </p>
                        ) : (
                            <form onSubmit={submit} className="mt-4 space-y-3">
                                <div>
                                    <label htmlFor="lot-item" className="field-label">
                                        Предмет
                                    </label>
                                    <select
                                        id="lot-item"
                                        value={data.item}
                                        onChange={(event) => setData('item', event.target.value)}
                                        className="field-input"
                                    >
                                        {sellable.map((item) => (
                                            <option key={item.value} value={item.value}>
                                                {item.label}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.item_id && <p className="field-error">{errors.item_id}</p>}
                                </div>

                                <div>
                                    <label htmlFor="lot-price" className="field-label">
                                        Цена, ¥
                                    </label>
                                    <input
                                        id="lot-price"
                                        type="number"
                                        min={1}
                                        step="0.01"
                                        value={data.price}
                                        onChange={(event) => setData('price', event.target.value)}
                                        className="field-input"
                                    />
                                    {errors.price && <p className="field-error">{errors.price}</p>}
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="btn-primary w-full py-2 text-xs"
                                >
                                    {processing ? 'Выставляем…' : 'Выставить лот'}
                                </button>
                            </form>
                        )}
                    </section>

                    <section className="panel p-5">
                        <div className="flex items-center justify-between">
                            <p className="mono-label">My lots</p>
                            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-600">
                                {myLots.length} active
                            </span>
                        </div>

                        {myLots.length === 0 ? (
                            <p className="mt-3 text-xs text-slate-500">Активных лотов нет.</p>
                        ) : (
                            <ul className="mt-3 space-y-2">
                                {myLots.map((lot) => (
                                    <li
                                        key={lot.id}
                                        className="flex items-center gap-3 rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-[11.5px] text-slate-200">
                                                {lot.name}
                                            </p>
                                            <p className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-amber-200/80">
                                                {formatYuan(lot.price)}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => cancel(lot)}
                                            className="rounded-lg px-2.5 py-1.5 text-[10px] text-slate-500 transition hover:bg-rose-400/10 hover:text-rose-300"
                                        >
                                            Снять
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
            </div>
        </GameLayout>
    );
}
