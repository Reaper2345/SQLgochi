import { Head, Link } from '@inertiajs/react';
import GameLayout from '../Layouts/GameLayout';
import type { Leader } from '../types';
import { formatYuan, initials } from '../lib/utils';

interface LeaderboardProps {
    leaders: Leader[];
}

function rankStyles(rank: number): string {
    if (rank === 1) return 'border-amber-300/25 bg-amber-300/[0.09] text-amber-200';
    if (rank === 2) return 'border-slate-300/20 bg-slate-300/[0.06] text-slate-200';
    if (rank === 3) return 'border-orange-300/20 bg-orange-300/[0.07] text-orange-200';
    return 'border-white/[0.07] bg-white/[0.02] text-slate-500';
}

function standing(rank: number): string {
    if (rank === 1) return 'Exchange legend';
    if (rank === 2) return 'Rising architect';
    if (rank === 3) return 'On the board';
    return 'In pursuit';
}

export default function Leaderboard({ leaders }: LeaderboardProps) {
    const leader = leaders[0];
    const topFiveCapital = leaders.reduce(
        (total, architect) => total + Number(architect.balance),
        0,
    );

    return (
        <GameLayout
            title="Leaderboard"
            eyebrow="Hall of architects"
            subtitle="The five sharpest schemas — and the balances that came with them."
            actions={
                <Link href="/orders" className="btn-ghost">
                    Find a contract
                </Link>
            }
        >
            <Head title="Leaderboard" />

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,1fr)]">
                <section className="panel overflow-hidden">
                    <div className="panel-header">
                        <div>
                            <p className="mono-label">Season standings</p>
                            <h2 className="mt-1 text-sm font-medium text-white">
                                Top-5 richest players
                            </h2>
                        </div>
                        <span className="rounded-full border border-emerald-300/15 bg-emerald-300/[0.05] px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-emerald-200/80">
                            Live balances
                        </span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[560px] border-collapse text-left">
                            <thead>
                                <tr className="border-b border-white/[0.06]">
                                    <th className="px-5 py-3 font-mono text-[9px] font-medium uppercase tracking-[0.18em] text-slate-600 sm:px-6">
                                        Rank
                                    </th>
                                    <th className="px-4 py-3 font-mono text-[9px] font-medium uppercase tracking-[0.18em] text-slate-600">
                                        Architect
                                    </th>
                                    <th className="px-4 py-3 text-right font-mono text-[9px] font-medium uppercase tracking-[0.18em] text-slate-600">
                                        Balance
                                    </th>
                                    <th className="px-5 py-3 text-right font-mono text-[9px] font-medium uppercase tracking-[0.18em] text-slate-600 sm:px-6">
                                        Standing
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
                                                    className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border font-mono text-[10px] font-semibold ${rankStyles(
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
                                                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold ${
                                                                rank === 1
                                                                    ? 'border-amber-300/25 bg-amber-300/[0.1] text-amber-200'
                                                                    : 'border-white/10 bg-white/[0.04] text-slate-300'
                                                            }`}
                                                        >
                                                            {initials(architect.name)}
                                                        </span>
                                                    )}
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-medium text-slate-100 transition hover:text-cyan-200">
                                                            {architect.name}
                                                        </p>
                                                        <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-600">
                                                            Architect #{architect.id}
                                                        </p>
                                                    </div>
                                                </Link>
                                            </td>
                                            <td className="px-4 py-4 text-right">
                                                <span className="font-mono text-sm text-cyan-200">
                                                    {formatYuan(architect.balance)}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4 text-right sm:px-6">
                                                <span className="text-[11px] text-slate-500">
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
                                            className="px-6 py-14 text-center text-sm text-slate-500"
                                        >
                                            No architects on the board yet. The first
                                            contract is still unclaimed.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex flex-col gap-2 border-t border-white/[0.06] px-5 py-4 text-[10px] text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                        <span>Ranking is based on liquid Yuan, not lifetime earnings.</span>
                        <span className="font-mono uppercase tracking-[0.14em]">
                            top-5 capital {formatYuan(topFiveCapital)}
                        </span>
                    </div>
                </section>

                <div className="space-y-5">
                    {leader && (
                        <section className="panel relative overflow-hidden p-5 sm:p-6">
                            <div className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-amber-300/[0.08] blur-2xl" />
                            <div className="relative flex items-center justify-between">
                                <p className="mono-label">Current leader</p>
                                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-300/20 bg-amber-300/[0.07] text-amber-200">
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
                                <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300/20 bg-amber-300/[0.09] text-lg font-semibold text-amber-100">
                                    {initials(leader.name)}
                                </span>
                                <div className="min-w-0">
                                    <Link
                                        href={`/profile/${leader.id}`}
                                        className="truncate text-lg font-semibold text-white transition hover:text-cyan-200"
                                    >
                                        {leader.name}
                                    </Link>
                                    <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-amber-200/70">
                                        Rank #01 · legend
                                    </p>
                                </div>
                            </div>

                            <div className="relative mt-5 rounded-xl border border-white/[0.07] bg-ink-950/40 p-4">
                                <p className="mono-label">Liquid balance</p>
                                <p className="mt-2 font-mono text-2xl text-cyan-200">
                                    {formatYuan(leader.balance)}
                                </p>
                            </div>

                            <p className="relative mt-4 text-[11px] leading-relaxed text-slate-500">
                                The crown is temporary. Every contract, purchase and bad
                                query can redraw this board.
                            </p>
                        </section>
                    )}

                    <section className="panel p-5 sm:p-6">
                        <p className="mono-label">How standings work</p>
                        <ul className="mt-4 space-y-3 text-xs leading-relaxed text-slate-400">
                            <li className="flex gap-3">
                                <span className="font-mono text-[10px] text-cyan-300/60">
                                    01
                                </span>
                                <span>Every account is ranked, administrators included.</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="font-mono text-[10px] text-cyan-300/60">
                                    02
                                </span>
                                <span>Balance is the amount currently in the wallet.</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="font-mono text-[10px] text-cyan-300/60">
                                    03
                                </span>
                                <span>The table refreshes with each completed order.</span>
                            </li>
                        </ul>
                        <div className="mt-5 border-t border-white/[0.06] pt-4 text-[10px] leading-relaxed text-slate-600">
                            Season resets and historical rankings are not part of this build.
                        </div>
                    </section>
                </div>
            </div>
        </GameLayout>
    );
}
