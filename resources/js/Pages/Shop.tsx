import { Head, router } from '@inertiajs/react';
import GameLayout from '../Layouts/GameLayout';
import { formatYuan } from '../lib/utils';

interface ShopItem {
    key: string;
    name: string;
    description: string;
    price: number;
    effect: Record<string, number>;
    icon: string;
    rarity: 'common' | 'rare' | 'epic';
}

interface InventoryRow {
    id: number;
    item_type: string;
    quantity: number;
    name: string;
    icon: string;
    effect: Record<string, number>;
}

interface ShopPet {
    id: number;
    name: string;
    type: string;
    hunger: number;
    happiness: number;
}

interface ShopProps {
    items: ShopItem[];
    inventory: InventoryRow[];
    balance: number;
    pet: ShopPet | null;
}

const effectLabels: Record<string, string> = {
    hunger: 'голод',
    happiness: 'настроение',
};

function effectSummary(effect: Record<string, number>): string {
    const parts = Object.entries(effect)
        .filter(([, value]) => Number(value) !== 0)
        .map(([key, value]) => `${effectLabels[key] ?? key} +${value}`);

    return parts.join(', ');
}

const rarityStyles: Record<string, string> = {
    common: 'border-slate-400/25 bg-slate-400/[0.07] text-slate-300',
    rare: 'border-cyan-300/25 bg-cyan-300/[0.08] text-cyan-200',
    epic: 'border-violet-300/25 bg-violet-300/[0.08] text-violet-200',
};

export default function Shop({ items, inventory, balance, pet }: ShopProps) {
    const buy = (item: ShopItem) =>
        router.post('/shop/buy', { item: item.key }, { preserveScroll: true });

    const use = (row: InventoryRow) =>
        router.post(`/inventory/${row.id}/use`, {}, { preserveScroll: true });

    return (
        <GameLayout
            title="Pet shop"
            eyebrow="NPC vendor"
            subtitle="Stock up on food and toys. Purchases land in your inventory — use them on the active companion."
            actions={
                <span className="rounded-xl border border-amber-300/20 bg-amber-300/[0.07] px-3 py-2 font-mono text-xs text-amber-200">
                    {formatYuan(balance)}
                </span>
            }
        >
            <Head title="Pet shop" />

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,1fr)]">
                <section className="space-y-4">
                    {items.map((item) => (
                        <article key={item.key} className="panel flex items-center gap-4 px-5 py-4">
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-2xl">
                                {item.icon}
                            </span>

                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="text-sm font-semibold text-white">{item.name}</h2>
                                    <span
                                        className={`rounded border px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.1em] ${rarityStyles[item.rarity] ?? rarityStyles.common}`}
                                    >
                                        {item.rarity}
                                    </span>
                                </div>
                                <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
                                    {item.description}
                                </p>
                                <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-cyan-200/70">
                                    {effectSummary(item.effect)}
                                </p>
                            </div>

                            <div className="shrink-0 text-right">
                                <p className="font-mono text-xs text-slate-300">{formatYuan(item.price)}</p>
                                <button
                                    type="button"
                                    onClick={() => buy(item)}
                                    disabled={balance < item.price}
                                    className="btn-primary mt-2 px-3 py-1.5 text-xs"
                                >
                                    Buy
                                </button>
                            </div>
                        </article>
                    ))}
                </section>

                <div className="space-y-5">
                    <section className="panel p-5">
                        <div className="flex items-center justify-between">
                            <p className="mono-label">Inventory</p>
                            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-600">
                                {inventory.length} types
                            </span>
                        </div>

                        {inventory.length === 0 ? (
                            <p className="mt-3 text-xs text-slate-500">
                                Пусто. Купите еду — она появится здесь.
                            </p>
                        ) : (
                            <ul className="mt-3 space-y-2">
                                {inventory.map((row) => (
                                    <li
                                        key={row.id}
                                        className="flex items-center gap-3 rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2"
                                    >
                                        <span className="text-lg">{row.icon}</span>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-[11.5px] font-medium text-slate-200">
                                                {row.name}
                                            </p>
                                            <p className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-slate-600">
                                                ×{row.quantity} · {effectSummary(row.effect)}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => use(row)}
                                            disabled={!pet}
                                            className="btn-ghost px-2.5 py-1.5 text-[10px]"
                                        >
                                            Use
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    <section className="panel p-5">
                        <p className="mono-label">Active companion</p>

                        {pet ? (
                            <div className="mt-3">
                                <p className="text-sm font-semibold text-white">{pet.name}</p>
                                <div className="mt-3 space-y-3">
                                    <div>
                                        <div className="mb-1 flex justify-between font-mono text-[10px] text-slate-500">
                                            <span>hunger</span>
                                            <span>{pet.hunger} / 100</span>
                                        </div>
                                        <div className="stat-bar">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-300 transition-all duration-500"
                                                style={{ width: `${pet.hunger}%` }}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <div className="mb-1 flex justify-between font-mono text-[10px] text-slate-500">
                                            <span>happiness</span>
                                            <span>{pet.happiness} / 100</span>
                                        </div>
                                        <div className="stat-bar">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-400 transition-all duration-500"
                                                style={{ width: `${pet.happiness}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <p className="mt-3 text-xs text-slate-500">
                                Нет активного питомца — предметы использовать нельзя.
                            </p>
                        )}
                    </section>
                </div>
            </div>
        </GameLayout>
    );
}
