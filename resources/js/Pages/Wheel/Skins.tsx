import { Head, Link, useForm, usePage } from '@inertiajs/react';
import GameLayout from '../../Layouts/GameLayout';
import { formatYuan } from '../../lib/utils';
import { RARITY_BADGE_CLASSES, rarityOf } from '../../lib/rarity';
import { rarityLabel } from '../../lib/translations';

interface SkinPrize {
    id: number;
    name: string;
    slot: string;
    rarity: string;
    weight: number;
    owned: boolean;
}

interface SkinsWheelProps {
    pity: { remaining: number; threshold: number };
    prizes: SkinPrize[];
    cost: number;
    balance: number;
}

const SLOT_LABELS: Record<string, string> = {
    hat: 'Шляпа',
    glasses: 'Очки',
    collar: 'Ошейник',
    shirt: 'Рубашка',
    pants: 'Штаны',
    accessory: 'Аксессуар',
};

export default function SkinsWheel({ prizes, cost, balance , pity }: SkinsWheelProps) {
    const { post, processing } = useForm({});
    const page = usePage<{ flash?: { success?: string | null; error?: string | null } }>();
    const flash = page.props.flash ?? {};

    const totalWeight = prizes.reduce((sum, prize) => sum + prize.weight, 0) || 1;
    const canAfford = balance >= cost;

    return (
        <GameLayout title="Колесо скинов" eyebrow="Гардероб" subtitle="Отдельное колесо только для косметики: шляпы, очки и ошейники.">
            <Head title="Колесо скинов" />

            <div className="flex flex-wrap items-center justify-end gap-3">
                <div className="flex items-center gap-3">
                    <span className="rounded-full border border-barber-line px-4 py-2 text-sm text-barber-muted">
                        Баланс {formatYuan(balance)}
                    </span>
                    <span className="rounded-full border border-signal/30 bg-signal/[0.08] px-4 py-2 text-sm text-signal">
                        Прокрутка {formatYuan(cost)}
                    </span>
                </div>
            </div>

            {flash.success && (
                <div className="mt-5 rounded-xl border border-signal/30 bg-signal/[0.08] px-4 py-3 text-sm text-signal">
                    {flash.success}
                </div>
            )}
            {flash.error && (
                <div className="mt-5 rounded-xl border border-[#b57d76]/35 bg-[#b57d76]/[0.10] px-4 py-3 text-sm text-[#c98f87]">
                    {flash.error}
                </div>
            )}

            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {prizes.map((prize) => {
                    const tier = rarityOf(prize.rarity);

                    return (
                        <div
                            key={prize.id}
                            className="panel flex items-center justify-between gap-3 p-4"
                            data-testid="skin-prize"
                        >
                            <div>
                                <p className="text-sm font-medium text-barber-text">{prize.name}</p>
                                <p className="mt-1 text-[12.5px] uppercase tracking-[0.14em] text-barber-muted">
                                    {SLOT_LABELS[prize.slot] ?? 'Аксессуар'}
                                </p>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                                <span
                                    className={`rounded-full border px-2.5 py-0.5 text-[12px] uppercase tracking-[0.14em] ${RARITY_BADGE_CLASSES[tier]}`}
                                >
                                    {rarityLabel(tier)}
                                </span>
                                <span className="text-[12px] text-neutral-500">
                                    {Math.round((prize.weight / totalWeight) * 100)}%
                                    {prize.owned ? ' · в гардеробе' : ''}
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    onClick={() => post('/wheel/skins/spin')}
                    disabled={processing || !canAfford || prizes.length === 0}
                    className="btn-primary px-6 py-3"
                    data-testid="spin-skins"
                >
                    {processing ? 'Крутим…' : `Крутить за ${formatYuan(cost)}`}
                </button>

                <span className="font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-500">
                    до гарантии без обычного скина: {pity.remaining}
                </span>

                <Link href="/wheel" className="btn-ghost px-5 py-3 text-xs">
                    Основное колесо
                </Link>

                {!canAfford && (
                    <span className="text-xs text-[#c98f87]">Недостаточно ¥ для прокрутки.</span>
                )}
            </div>
        </GameLayout>
    );
}
