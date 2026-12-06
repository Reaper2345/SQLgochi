import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import GameLayout from '../Layouts/GameLayout';
import { formatYuan } from '../lib/utils';
import { rarityLabel } from '../lib/translations';

interface Segment {
    key: string;
    label: string;
    type: string;
    rarity: string;
    color: string;
}

interface SpinResult {
    index: number;
    balance: number;
    detail: string;
    prize: { key: string; label: string; type: string; rarity: string };
}

interface HistoryItem {
    id: number;
    label: string;
    type: string;
    rarity: string;
    created_at: string | null;
}

interface WheelProps {
    segments: Segment[];
    cost: number;
    balance: number;
    history: HistoryItem[];
    pity: { remaining: number; threshold: number };
}

const rarityStyles: Record<string, string> = {
    common: 'border-neutral-400/25 bg-neutral-400/[0.08] text-neutral-300',
    rare: 'border-[#c9a961]/30 bg-[#c9a961]/[0.09] text-[#e0cb96]',
    epic: 'border-[#b8a9c9]/30 bg-[#b8a9c9]/[0.1] text-[#cfc3dd]',
};

function csrfToken(): string {
    return document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
}

export default function Wheel({ segments, cost, balance, history , pity }: WheelProps) {
    const [rotation, setRotation] = useState(0);
    const [spinning, setSpinning] = useState(false);
    const [result, setResult] = useState<SpinResult | null>(null);
    const [balanceState, setBalanceState] = useState(balance);
    const [error, setError] = useState<string | null>(null);

    const segmentAngle = 360 / Math.max(1, segments.length);
    const stops = segments
        .map((segment, index) => `${segment.color} ${index * segmentAngle}deg ${(index + 1) * segmentAngle}deg`)
        .join(', ');

    const canAfford = balanceState >= cost;

    const spin = async () => {
        if (spinning) {
            return;
        }

        setSpinning(true);
        setError(null);
        setResult(null);

        try {
            const response = await fetch('/wheel/spin', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-CSRF-TOKEN': csrfToken(),
                },
                credentials: 'same-origin',
                body: JSON.stringify({}),
            });

            const payload = (await response.json()) as SpinResult & { error?: string };

            if (!response.ok || payload.error) {
                setError(payload.error ?? 'Прокрутка не удалась.');
                setSpinning(false);

                return;
            }

            const targetMod = (360 - (payload.index * segmentAngle + segmentAngle / 2)) % 360;
            const currentMod = ((rotation % 360) + 360) % 360;
            const delta = ((targetMod - currentMod) % 360 + 360) % 360;

            setRotation(rotation + 360 * 5 + delta);
            setBalanceState(payload.balance);

            window.setTimeout(() => {
                setResult(payload);
                setSpinning(false);
            }, 4300);
        } catch {
            setError('Сетевая ошибка. Попробуйте снова.');
            setSpinning(false);
        }
    };

    return (
        <GameLayout
            title="Колесо фортуны"
            eyebrow="Гача"
            subtitle="Одна прокрутка стоит юаней. Обычная еда, редкие скины, эпические питомцы — решает колесо."
            actions={
                <span className="rounded-xl border border-[#c9a961]/20 bg-[#c9a961]/[0.07] px-3 py-2 font-sans text-xs text-[#e0cb96]">
                    {formatYuan(balanceState)}
                </span>
            }
        >
            <Head title="Колесо фортуны" />

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)]">
                <section className="panel p-5 sm:p-7">
                    <div className="relative mx-auto aspect-square w-full max-w-[360px] select-none">
                        <div className="absolute left-1/2 top-0 z-30 -translate-x-1/2 -translate-y-1/2">
                            <svg width="30" height="26" viewBox="0 0 30 26" aria-hidden="true">
                                <path d="M15 26 L0 0 H30 Z" fill="#22d3ee" />
                            </svg>
                        </div>

                        <div
                            className="absolute inset-0 overflow-hidden rounded-full border-[6px] border-ink-700"
                            style={{
                                background: `conic-gradient(${stops})`,
                                transform: `rotate(${rotation}deg)`,
                                transition: spinning
                                    ? 'transform 4.2s cubic-bezier(0.12, 0.78, 0.06, 1)'
                                    : 'none',
                                boxShadow:
                                    '0 0 0 1px rgba(201,169,97,0.22), inset 0 0 46px rgba(0,0,0,0.6)',
                            }}
                        >
                            {segments.map((segment, index) => (
                                <div
                                    key={`${segment.key}-line`}
                                    className="absolute left-1/2 top-0 h-1/2 w-px origin-bottom bg-white/10"
                                    style={{ transform: `rotate(${index * segmentAngle}deg)` }}
                                />
                            ))}

                            {segments.map((segment, index) => (
                                <div
                                    key={segment.key}
                                    className="absolute inset-0"
                                    style={{ transform: `rotate(${index * segmentAngle + segmentAngle / 2}deg)` }}
                                >
                                    <span className="absolute left-1/2 top-[6%] -translate-x-1/2 whitespace-nowrap font-sans text-[12px] uppercase tracking-[0.08em] text-white/85 [text-shadow:0_1px_2px_rgba(0,0,0,0.85)]">
                                        {segment.label}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div className="absolute left-1/2 top-1/2 z-20 flex h-[34%] w-[34%] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-white/15 bg-ink-950/95 shadow-panel">
                            <span className="font-sans text-[12px] uppercase tracking-[0.16em] text-neutral-500">
                                цена
                            </span>
                            <span className="text-sm font-semibold text-white">{cost} ¥</span>
                        </div>
                    </div>

                    <p className="mt-4 text-center font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-500">
                        до гарантированного питомца: {pity.remaining} прокруток
                    </p>

                    <div className="mt-6 flex flex-col items-center gap-3">
                        <button
                            type="button"
                            onClick={spin}
                            disabled={spinning || !canAfford}
                            className="btn-primary w-full max-w-[280px] py-3 text-sm"
                        >
                            {spinning ? 'Крутится…' : `Крутить · ${cost} ¥`}
                        </button>

                        {!canAfford && (
                            <p className="text-[12.5px] text-[#e0cb96]/80">
                                Не хватает юаней — сдайте заказ или продайте что-нибудь.
                            </p>
                        )}

                        {error && (
                            <p className="rounded-lg border border-[#b57d76]/30 bg-[#b57d76]/[0.08] px-3 py-2 font-sans text-[12.5px] text-rose-200">
                                {error}
                            </p>
                        )}
                    </div>
                </section>

                <div className="space-y-5">
                    <section className="panel p-5">
                        <p className="mono-label">Приз</p>

                        {result ? (
                            <div className="mt-3">
                                <span
                                    className={`inline-flex rounded-md border px-2 py-1 font-sans text-[12px] uppercase tracking-[0.14em] ${rarityStyles[result.prize.rarity] ?? rarityStyles.common}`}
                                >
                                    {rarityLabel(result.prize.rarity)}
                                </span>
                                <p className="mt-3 text-lg font-semibold text-white">
                                    {result.prize.label}
                                </p>
                                <p className="mt-1 text-xs leading-relaxed text-neutral-400">
                                    {result.detail}
                                </p>
                                <div className="mt-3 flex flex-wrap gap-2">
                                    {(result.prize.type === 'pet' || result.prize.type === 'skin') && (
                                        <Link href="/pets" className="btn-ghost px-3 py-1.5 text-xs">
                                            Открыть питомцев
                                        </Link>
                                    )}
                                    {result.prize.type === 'item' && (
                                        <Link href="/shop" className="btn-ghost px-3 py-1.5 text-xs">
                                            Открыть магазин
                                        </Link>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <p className="mt-3 text-xs leading-relaxed text-neutral-500">
                                {spinning
                                    ? 'Колесо решает…'
                                    : 'Нажмите «Крутить», чтобы получить приз. Баланс списывается сразу.'}
                            </p>
                        )}
                    </section>

                    <section className="panel p-5">
                        <p className="mono-label">Последние прокрутки</p>

                        {history.length === 0 ? (
                            <p className="mt-3 text-xs text-neutral-500">Пока ни одной прокрутки.</p>
                        ) : (
                            <ul className="mt-3 space-y-2">
                                {history.map((spin) => (
                                    <li
                                        key={spin.id}
                                        className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2"
                                    >
                                        <span className="truncate text-[13px] text-neutral-300">
                                            {spin.label}
                                        </span>
                                        <span
                                            className={`shrink-0 rounded border px-1.5 py-0.5 font-sans text-[12px] uppercase tracking-[0.1em] ${rarityStyles[spin.rarity] ?? rarityStyles.common}`}
                                        >
                                            {rarityLabel(spin.rarity)}
                                        </span>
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
