import { Head, Link } from '@inertiajs/react';
import GameLayout from '../Layouts/GameLayout';
import type { Leader } from '../types';
import { formatYuan, initials } from '../lib/utils';

interface SeasonRow {
    id: number;
    name: string;
    points: number;
    completed: number;
    avatar_url: string | null;
}

interface LeaderboardProps {
    leaders: Leader[];
    season: { label: string; starts_at: string; ends_at: string };
    seasonLeaders: SeasonRow[];
    seasonMe: { points: number; completed: number; place: number | null } | null;
    seasonHistory: Array<{ label: string; points: number; completed: number; winner: string | null }>;
}

function rankStyles(rank: number): string {
    if (rank === 1) return 'border-[#c9a961]/25 bg-[#c9a961]/[0.09] text-[#e0cb96]';
    if (rank === 2) return 'border-neutral-300/20 bg-neutral-300/[0.06] text-slate-200';
    if (rank === 3) return 'border-orange-300/20 bg-orange-300/[0.07] text-orange-200';
    return 'border-white/[0.07] bg-white/[0.02] text-neutral-500';
}

function standing(rank: number): string {
    if (rank === 1) return 'Легенда биржи';
    if (rank === 2) return 'Восходящий архитектор';
    if (rank === 3) return 'В топе';
    return 'Догоняет';
}

export default function Leaderboard({ leaders, season, seasonLeaders, seasonMe, seasonHistory }: LeaderboardProps) {
    const leader = leaders[0];
    const topFiveCapital = leaders.reduce(
        (total, architect) => total + Number(architect.balance),
        0,
    );

    return (
        <GameLayout
            title="Рейтинг"
            eyebrow="Зал архитекторов"
            subtitle="Пять самых точных схем — и балансы, которые к ним прилагаются."
            actions={
                <Link href="/orders" className="btn-ghost">
                    Найти заказ
                </Link>
            }
        >
            <Head title="Рейтинг" />

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,1fr)]">
                <section className="panel overflow-hidden">
                    <div className="panel-header">
                        <div>
                            <p className="mono-label">Положение в сезоне</p>
                            <h2 className="mt-1 text-sm font-medium text-white">
                                Топ-5 богатейших игроков
                            </h2>
                        </div>
                        <span className="rounded-full border border-[#9caf8e]/15 bg-[#9caf8e]/[0.05] px-2.5 py-1 font-sans text-[12px] uppercase tracking-[0.12em] text-[#b3c4a6]/80">
                            Живые балансы
                        </span>
                    </div>

                    <div className="overflow-x-auto">
                        <table aria-label="Топ архитекторов по балансу" className="w-full min-w-[560px] border-collapse text-left">
                            <thead>
                                <tr className="border-b border-white/[0.06]">
                                    <th scope="col" className="px-5 py-3 font-sans text-[12px] font-medium uppercase tracking-[0.16em] text-neutral-600 sm:px-6">
                                        Место
                                    </th>
                                    <th scope="col" className="px-4 py-3 font-sans text-[12px] font-medium uppercase tracking-[0.16em] text-neutral-600">
                                        Архитектор
                                    </th>
                                    <th scope="col" className="px-4 py-3 text-right font-sans text-[12px] font-medium uppercase tracking-[0.16em] text-neutral-600">
                                        Баланс
                                    </th>
                                    <th scope="col" className="px-5 py-3 text-right font-sans text-[12px] font-medium uppercase tracking-[0.16em] text-neutral-600 sm:px-6">
                                        Статус
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {leaders.map((architect, index) => {
                                    const rank = index + 1;

                                    return (
                                        <tr
                                            key={architect.id}
                                            className="border-b border-white/[0.045] transition last:border-0 hover:bg-white/[0.025]"
                                        >
                                            <td className="px-5 py-4 sm:px-6">
                                                <span
                                                    className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border font-sans text-[12px] font-semibold ${rankStyles(
                                                        rank,
                                                    )}`}
                                                >
                                                    {String(rank).padStart(2, '0')}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4">
                                                <Link
                                                    href={`/profile/${architect.id}`}
                                                    className="flex items-center gap-3"
                                                >
                                                    {architect.avatar_url ? (
                                                        <img
                                                            src={architect.avatar_url}
                                                            alt={architect.name}
                                                            className="h-9 w-9 shrink-0 rounded-full border border-white/15 object-cover"
                                                        />
                                                    ) : (
                                                        <span
                                                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-[12px] font-semibold ${
                                                                rank === 1
                                                                    ? 'border-[#c9a961]/25 bg-[#c9a961]/[0.1] text-[#e0cb96]'
                                                                    : 'border-white/10 bg-white/[0.04] text-neutral-300'
                                                            }`}
                                                        >
                                                            {initials(architect.name)}
                                                        </span>
                                                    )}
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-medium text-slate-100 transition hover:text-[#e0cb96]">
                                                            {architect.name}
                                                        </p>
                                                        <p className="mt-0.5 font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">
                                                            Архитектор #{architect.id}
                                                        </p>
                                                    </div>
                                                </Link>
                                            </td>
                                            <td className="px-4 py-4 text-right">
                                                <span className="font-sans text-sm text-[#e0cb96]">
                                                    {formatYuan(architect.balance)}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4 text-right sm:px-6">
                                                <span className="text-[12.5px] text-neutral-500">
                                                    {standing(rank)}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}

                                {leaders.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={4}
                                            className="px-6 py-14 text-center text-sm text-neutral-500"
                                        >
                                            На доске пока нет архитекторов. Первый контракт ещё никто не взял.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex flex-col gap-2 border-t border-white/[0.06] px-5 py-4 text-[12px] text-neutral-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                        <span>Рейтинг считается по свободным юаням, а не по заработку за всё время.</span>
                        <span className="font-sans uppercase tracking-[0.14em]">
                            капитал топ-5 {formatYuan(topFiveCapital)}
                        </span>
                    </div>
                </section>

                <div className="space-y-5">
                    {leader && (
                        <section className="panel relative overflow-hidden p-5 sm:p-6">
                            <div className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-[#c9a961]/[0.08] blur-2xl" />
                            <div className="relative flex items-center justify-between">
                                <p className="mono-label">Текущий лидер</p>
                                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#c9a961]/20 bg-[#c9a961]/[0.07] text-[#e0cb96]">
                                    <svg
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.7"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    >
                                        <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" />
                                        <path d="M7 6H4.5v2A3.5 3.5 0 0 0 8 11.5M17 6h2.5v2a3.5 3.5 0 0 1-3.5 3.5" />
                                    </svg>
                                </span>
                            </div>

                            <div className="relative mt-5 flex items-center gap-4">
                                <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#c9a961]/20 bg-[#c9a961]/[0.09] text-lg font-semibold text-amber-100">
                                    {initials(leader.name)}
                                </span>
                                <div className="min-w-0">
                                    <Link
                                        href={`/profile/${leader.id}`}
                                        className="inline-flex min-h-[28px] items-center truncate py-1 text-lg font-semibold text-white transition hover:text-[#e0cb96]"
                                    >
                                        {leader.name}
                                    </Link>
                                    <p className="mt-1 font-sans text-[12px] uppercase tracking-[0.16em] text-[#e0cb96]/70">
                                        Ранг #01 · легенда
                                    </p>
                                </div>
                            </div>

                            <div className="relative mt-5 rounded-xl border border-white/[0.07] bg-ink-950/40 p-4">
                                <p className="mono-label">Свободный баланс</p>
                                <p className="mt-2 font-sans text-2xl text-[#e0cb96]">
                                    {formatYuan(leader.balance)}
                                </p>
                            </div>

                            <p className="relative mt-4 text-[12.5px] leading-relaxed text-neutral-500">
                                Корона временна: любой заказ, покупка или неудачный запрос могут переписать эту доску.
                            </p>
                        </section>
                    )}

                    <section className="panel p-5 sm:p-6">
                        <p className="mono-label">Как считается рейтинг</p>
                        <ul className="mt-4 space-y-3 text-xs leading-relaxed text-neutral-400">
                            <li className="flex gap-3">
                                <span className="font-sans text-[12px] text-[#c9a961]/60">
                                    01
                                </span>
                                <span>В рейтинге участвуют все аккаунты, включая администраторов.</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="font-sans text-[12px] text-[#c9a961]/60">
                                    02
                                </span>
                                <span>Баланс — это сумма, которая сейчас лежит в кошельке.</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="font-sans text-[12px] text-[#c9a961]/60">
                                    03
                                </span>
                                <span>Таблица обновляется после каждого выполненного заказа.</span>
                            </li>
                        </ul>
                        <div className="mt-5 border-t border-white/[0.06] pt-4 text-[12px] leading-relaxed text-neutral-600">
                            Сброс сезонов и исторические рейтинги в этой версии не предусмотрены.
                        </div>
                    </section>
                </div>
            </div>
            <section className="mt-8" data-testid="sezon-section">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <p className="mono-label text-[#c9a961]">Сезон</p>
                        <h2 className="mt-1 font-display text-2xl text-white">{season.label}</h2>
                        <p className="mt-1 text-xs text-neutral-500">
                            Соревнование по сумме наград за завершённые заказы. Сброс — 1-го числа.
                        </p>
                    </div>
                    {seasonMe && (
                        <div className="rounded-xl border border-[#c9a961]/25 bg-[#c9a961]/[0.06] px-4 py-2 text-right">
                            <p className="font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-500">ваш сезон</p>
                            <p className="mt-1 text-sm text-white">
                                {formatYuan(seasonMe.points)} · {seasonMe.completed} заказов
                                {seasonMe.place !== null && (
                                    <span className="ml-2 text-[#e0cb96]">#{seasonMe.place}</span>
                                )}
                            </p>
                        </div>
                    )}
                </div>

                <div className="mt-4 overflow-x-auto rounded-2xl border border-white/[0.08]">
                    <table aria-label="Турнирная таблица сезона" className="w-full text-left text-sm">
                        <thead className="bg-white/[0.02] font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">
                            <tr>
                                <th scope="col" className="px-4 py-3">#</th>
                                <th scope="col" className="px-4 py-3">Архитектор</th>
                                <th scope="col" className="px-4 py-3 text-right">Заказов</th>
                                <th scope="col" className="px-4 py-3 text-right">Очки сезона</th>
                            </tr>
                        </thead>
                        <tbody>
                            {seasonLeaders.length === 0 && (
                                <tr>
                                    <td colSpan={4} className="px-4 py-8 text-center text-xs text-neutral-500">
                                        В этом сезоне ещё никто не сдал заказ. Будьте первым.
                                    </td>
                                </tr>
                            )}
                            {seasonLeaders.map((row, index) => (
                                <tr key={row.id} className="border-t border-white/[0.06]">
                                    <td className="px-4 py-3 font-sans text-xs text-neutral-500">
                                        {String(index + 1).padStart(2, '0')}
                                    </td>
                                    <td className="px-4 py-3">
                                        <Link href={`/profile/${row.id}`} className="inline-flex min-h-[28px] items-center py-1 text-white hover:text-[#e0cb96]">
                                            {row.name}
                                        </Link>
                                    </td>
                                    <td className="px-4 py-3 text-right text-neutral-400">{row.completed}</td>
                                    <td className="px-4 py-3 text-right text-[#e0cb96]">{formatYuan(row.points)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {seasonHistory.map((row) => (
                        <div key={row.label} className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3">
                            <p className="font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">
                                {row.label}
                            </p>
                            {row.winner ? (
                                <>
                                    <p className="mt-1.5 text-sm text-white">{row.winner}</p>
                                    <p className="mt-1 font-sans text-[12px] text-neutral-500">
                                        {formatYuan(row.points)} · {row.completed} заказов
                                    </p>
                                </>
                            ) : (
                                <p className="mt-1.5 text-xs text-neutral-500">без сданных заказов</p>
                            )}
                        </div>
                    ))}
                </div>
            </section>

        </GameLayout>
    );
}
