import { Head, router, usePage } from '@inertiajs/react';
import GameLayout from '../Layouts/GameLayout';
import type { SharedProps } from '../types';
import { formatYuan, initials } from '../lib/utils';

export default function Profile() {
    const { auth } = usePage<SharedProps>().props;
    const user = auth.user;

    return (
        <GameLayout
            title="Profile"
            eyebrow="Architect record"
            subtitle="Your identity in the exchange. Public profile editing arrives in a later build."
            actions={
                <button
                    type="button"
                    onClick={() => router.post('/logout')}
                    className="btn-ghost"
                >
                    Log out
                </button>
            }
        >
            <Head title="Profile" />

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(300px,1fr)]">
                <section className="panel overflow-hidden">
                    <div className="panel-header">
                        <span className="mono-label">Personal dossier</span>
                        <span className="rounded-full border border-emerald-300/15 bg-emerald-300/[0.05] px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-emerald-200/80">
                            Verified
                        </span>
                    </div>

                    <div className="p-5 sm:p-6">
                        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                            <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-cyan-300/20 bg-gradient-to-br from-cyan-300/[0.12] to-transparent text-2xl font-semibold text-cyan-100 shadow-glow">
                                {initials(user?.name ?? 'Architect')}
                            </span>
                            <div className="min-w-0">
                                <p className="mono-label">
                                    {user?.role === 'admin'
                                        ? 'Exchange administrator'
                                        : 'Independent architect'}
                                </p>
                                <h2 className="mt-1.5 truncate text-2xl font-semibold tracking-tight text-white">
                                    {user?.name ?? 'Architect'}
                                </h2>
                                <p className="mt-1 truncate font-mono text-[11px] text-slate-500">
                                    {user?.email}
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 grid gap-3 sm:grid-cols-3">
                            <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
                                <p className="mono-label">Balance</p>
                                <p className="mt-2 font-mono text-lg text-cyan-200">
                                    {formatYuan(user?.balance ?? 0)}
                                </p>
                            </div>
                            <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
                                <p className="mono-label">Role</p>
                                <p className="mt-2 text-sm font-medium capitalize text-slate-200">
                                    {user?.role ?? '—'}
                                </p>
                            </div>
                            <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
                                <p className="mono-label">Architect ID</p>
                                <p className="mt-2 font-mono text-lg text-slate-300">
                                    #{String(user?.id ?? 0).padStart(4, '0')}
                                </p>
                            </div>
                        </div>

                        <div className="mt-5 rounded-xl border border-white/[0.07] bg-ink-950/35 p-4">
                            <p className="mono-label">Bio</p>
                            <p className="mt-2 text-sm leading-relaxed text-slate-400">
                                {user?.bio ||
                                    'No bio yet. Soon you will be able to tell the exchange who you are and which schemas you love.'}
                            </p>
                        </div>
                    </div>

                    <div className="border-t border-white/[0.06] px-5 py-4 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-600 sm:px-6">
                        Profile editing // pending
                    </div>
                </section>

                <div className="space-y-5">
                    <section className="panel p-5 sm:p-6">
                        <p className="mono-label">Account integrity</p>
                        <ul className="mt-4 space-y-4">
                            <li className="flex items-center justify-between gap-4">
                                <div>
                                    <p className="text-xs font-medium text-slate-300">
                                        Email
                                    </p>
                                    <p className="mt-1 max-w-[210px] truncate font-mono text-[10px] text-slate-600">
                                        {user?.email}
                                    </p>
                                </div>
                                <span className="rounded-md border border-emerald-300/15 bg-emerald-300/[0.05] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-emerald-200/80">
                                    verified
                                </span>
                            </li>
                            <li className="flex items-center justify-between gap-4 border-t border-white/[0.06] pt-4">
                                <div>
                                    <p className="text-xs font-medium text-slate-300">
                                        Password
                                    </p>
                                    <p className="mt-1 text-[10px] text-slate-600">
                                        Managed by Fortify
                                    </p>
                                </div>
                                <span className="rounded-md border border-white/10 bg-white/[0.025] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-slate-500">
                                    secured
                                </span>
                            </li>
                        </ul>
                    </section>

                    <section className="panel p-5 sm:p-6">
                        <p className="mono-label">Exchange signature</p>
                        <div className="mt-4 rounded-xl border border-white/[0.06] bg-ink-950/50 p-4 font-mono text-[10px] leading-relaxed text-slate-500">
                            <p className="text-slate-600">// architect manifest</p>
                            <p className="mt-2">
                                identity{' '}
                                <span className="text-cyan-300/60">=</span>{' '}
                                <span className="text-emerald-300/70">
                                    &apos;{user?.name ?? 'architect'}&apos;
                                </span>
                            </p>
                            <p>
                                balance{' '}
                                <span className="text-cyan-300/60">=</span>{' '}
                                <span className="text-amber-300/70">
                                    {Number(user?.balance ?? 0).toFixed(2)}
                                </span>
                            </p>
                            <p>
                                role{' '}
                                <span className="text-cyan-300/60">=</span>{' '}
                                <span className="text-violet-300/70">
                                    &apos;{user?.role ?? 'user'}&apos;
                                </span>
                            </p>
                        </div>
                    </section>
                </div>
            </div>
        </GameLayout>
    );
}
