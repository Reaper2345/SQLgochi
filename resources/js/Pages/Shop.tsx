import { Head, router } from '@inertiajs/react';
import GameLayout from '../Layouts/GameLayout';
import { formatYuan } from '../lib/utils';
import { rarityLabel } from '../lib/translations';

interface ShopItem {
    key: string;
    name: string;
    description: string;
    price: number;
    effect: Record<string, number>;
    icon: string;
    rarity: 'common' | 'rare' | 'epic';
}

interface ИнвентарьRow {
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

interface ShopSpecies {
    id: number;
    slug: string;
    name: string;
    rarity: string;
    description: string | null;
    sprite_type: string;
    price: number;
}

interface ShopProps {
    items: ShopItem[];
    inventory: ИнвентарьRow[];
    balance: number;
    pet: ShopPet | null;
    species: ShopSpecies[];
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
    common: 'border-neutral-400/25 bg-neutral-400/[0.07] text-neutral-300',
    rare: 'border-[#c9a961]/25 bg-[#c9a961]/[0.08] text-[#e0cb96]',
    epic: 'border-[#b8a9c9]/25 bg-[#b8a9c9]/[0.08] text-[#cfc3dd]',
    legendary: 'border-[#c9a961]/40 bg-[#c9a961]/[0.10] text-[#e0cb96]',
};

export default function Shop({ items, inventory, balance, pet, species }: ShopProps) {
    const buy = (item: ShopItem) =>
        router.post('/shop/buy', { item: item.key }, { preserveScroll: true });

    const buyPet = (row: ShopSpecies) =>
        router.post(`/shop/pet/${row.id}`, {}, { preserveScroll: true });

    const use = (row: ИнвентарьRow) =>
        router.post(`/inventory/${row.id}/use`, {}, { preserveScroll: true });

    return (
        <GameLayout
            title="Зоомагазин"
            eyebrow="Торговец"
            subtitle="Закупайтесь едой и игрушками. Покупки падают в инвентарь — применяйте их к активному питомцу."
            actions={
                <span className="rounded-xl border border-[#c9a961]/20 bg-[#c9a961]/[0.07] px-3 py-2 font-sans text-xs text-[#e0cb96]">
                    {formatYuan(balance)}
                </span>
            }
        >
            <Head title="Зоомагазин" />

            {species.length > 0 && (
                <section className="panel mb-5 p-5" data-testid="shop-species">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                            <p className="mono-label text-[#c9a961]">Питомцы</p>
                            <h2 className="mt-1 font-display text-xl text-white">Живые обитатели схем</h2>
                        </div>
                        <span className="font-sans text-[12px] uppercase tracking-[0.14em] text-neutral-600">
                            цена зависит от редкости
                        </span>
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {species.map((row) => (
                            <article
                                key={row.id}
                                className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <h3 className="text-sm font-medium text-white">{row.name}</h3>
                                    <span
                                        className={`rounded-full border px-2 py-0.5 font-sans text-[12px] uppercase tracking-[0.12em] ${
                                            rarityStyles[row.rarity] ?? rarityStyles.common
                                        }`}
                                    >
                                        {rarityLabel(row.rarity)}
                                    </span>
                                </div>
                                <p className="mt-2 text-[13px] leading-relaxed text-neutral-500">
                                    {row.description}
                                </p>
                                <div className="mt-3 flex items-center justify-between">
                                    <span className="font-sans text-xs text-[#e0cb96]">{formatYuan(row.price)}</span>
                                    <button
                                        type="button"
                                        onClick={() => buyPet(row)}
                                        disabled={balance < row.price}
                                        className="btn-primary min-h-[40px] px-3 py-2 text-xs"
                                    >
                                        Купить
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                </section>
            )}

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
                                        className={`rounded border px-1.5 py-0.5 font-sans text-[12px] uppercase tracking-[0.1em] ${rarityStyles[item.rarity] ?? rarityStyles.common}`}
                                    >
                                        {rarityLabel(item.rarity)}
                                    </span>
                                </div>
                                <p className="mt-1 text-[13px] leading-relaxed text-neutral-500">
                                    {item.description}
                                </p>
                                <p className="mt-1.5 font-sans text-[12px] uppercase tracking-[0.12em] text-[#e0cb96]/70">
                                    {effectSummary(item.effect)}
                                </p>
                            </div>

                            <div className="shrink-0 text-right">
                                <p className="font-sans text-xs text-neutral-300">{formatYuan(item.price)}</p>
                                <button
                                    type="button"
                                    onClick={() => buy(item)}
                                    disabled={balance < item.price}
                                    className="btn-primary mt-2 min-h-[40px] px-3 py-2 text-xs"
                                >
                                    Купить
                                </button>
                            </div>
                        </article>
                    ))}
                </section>

                <div className="space-y-5">
                    <section className="panel p-5">
                        <div className="flex items-center justify-between">
                            <p className="mono-label">Инвентарь</p>
                            <span className="font-sans text-[12px] uppercase tracking-[0.14em] text-neutral-600">
                                {inventory.length} видов
                            </span>
                        </div>

                        {inventory.length === 0 ? (
                            <p className="mt-3 text-xs text-neutral-500">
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
                                            <p className="truncate text-[13px] font-medium text-slate-200">
                                                {row.name}
                                            </p>
                                            <p className="font-sans text-[12px] uppercase tracking-[0.1em] text-neutral-600">
                                                ×{row.quantity} · {effectSummary(row.effect)}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => use(row)}
                                            disabled={!pet}
                                            className="btn-ghost px-2.5 py-1.5 text-[12px]"
                                        >
                                            Использовать
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    <section className="panel p-5">
                        <p className="mono-label">Активный питомец</p>

                        {pet ? (
                            <div className="mt-3">
                                <p className="text-sm font-semibold text-white">{pet.name}</p>
                                <div className="mt-3 space-y-3">
                                    <div>
                                        <div className="mb-1 flex justify-between font-sans text-[12px] text-neutral-500">
                                            <span>сытость</span>
                                            <span>{pet.hunger} / 100</span>
                                        </div>
                                        <div className="stat-bar">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-[#c9a961] to-[#9caf8e] transition-all duration-500"
                                                style={{ width: `${pet.hunger}%` }}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <div className="mb-1 flex justify-between font-sans text-[12px] text-neutral-500">
                                            <span>настроение</span>
                                            <span>{pet.happiness} / 100</span>
                                        </div>
                                        <div className="stat-bar">
                                            <div
                                                className="h-full rounded-full bg-gradient-to-r from-[#c9a961] to-[#8a7442] transition-all duration-500"
                                                style={{ width: `${pet.happiness}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <p className="mt-3 text-xs text-neutral-500">
                                Нет активного питомца — предметы использовать нельзя.
                            </p>
                        )}
                    </section>
                </div>
            </div>
        </GameLayout>
    );
}
