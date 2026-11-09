import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

const reportUrl = 'https://t.me/chto_tebe_ot_menya_nado_blean';
const reportLabel = 'Багрепорт: @chto_tebe_ot_menya_nado_blean';

interface AuthLayoutProps {
    title: string;
    subtitle: string;
    eyebrow?: string;
    children: ReactNode;
}

export default function AuthLayout({
    title,
    subtitle,
    eyebrow = 'Secure terminal',
    children,
}: AuthLayoutProps) {
    return (
        <div className="auth-bg relative flex min-h-screen flex-col overflow-hidden">
            <div className="pointer-events-none absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-cyan-400/[0.06] blur-3xl" />
            <div className="pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-teal-400/[0.05] blur-3xl" />

            <div className="relative mx-auto grid w-full max-w-7xl flex-1 lg:grid-cols-[1.02fr_0.98fr]">
                <section className="flex flex-col px-5 py-6 sm:px-10 sm:py-8 lg:px-14 lg:py-9">
                    <header>
                        <Link href="/" className="inline-flex items-center gap-3">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-300/[0.08] text-cyan-200 shadow-glow">
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.7"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-5 w-5"
                                    aria-hidden="true"
                                >
                                    <ellipse cx="12" cy="5.5" rx="7" ry="3" />
                                    <path d="M5 5.5v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
                                    <path d="M5 11.5v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
                                </svg>
                            </span>
                            <span>
                                <span className="block text-sm font-semibold tracking-wide text-white">
                                    SQL TAMAGOTCHI
                                </span>
                                <span className="block font-mono text-[9px] uppercase tracking-[0.24em] text-slate-500">
                                    Architect&apos;s Exchange
                                </span>
                            </span>
                        </Link>
                    </header>

                    <div className="flex flex-1 items-center py-10 sm:py-14">
                        <div className="w-full max-w-[420px]">
                            <div className="flex items-center gap-2.5">
                                <span className="h-1 w-1 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.9)]" />
                                <p className="mono-label text-cyan-300/70">{eyebrow}</p>
                            </div>
                            <h1 className="mt-4 text-[2rem] font-semibold leading-[1.15] tracking-tight text-white sm:text-[2.5rem]">
                                {title}
                            </h1>
                            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
                                {subtitle}
                            </p>

                            <div className="mt-8">{children}</div>
                        </div>
                    </div>

                    <footer className="flex flex-col gap-2 border-t border-white/[0.06] pt-5 text-[11px] text-slate-600 sm:flex-row sm:items-center sm:justify-between">
                        <p>SQL Tamagotchi · build 0.1</p>
                        <a
                            href={reportUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="w-fit transition hover:text-slate-300"
                        >
                            {reportLabel}
                        </a>
                    </footer>
                </section>

                <aside className="relative hidden border-l border-white/[0.07] lg:flex lg:flex-col lg:justify-center lg:px-12 xl:px-16">
                    <div className="absolute inset-0 bg-gradient-to-b from-cyan-300/[0.025] via-transparent to-transparent" />

                    <div className="relative">
                        <div className="flex items-center justify-between">
                            <p className="mono-label text-slate-500">Live specimen</p>
                            <span className="flex items-center gap-1.5 rounded-full border border-emerald-300/15 bg-emerald-300/[0.05] px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.18em] text-emerald-200/80">
                                <span className="h-1 w-1 rounded-full bg-emerald-300" />
                                Stable
                            </span>
                        </div>

                        <div className="relative mt-4 overflow-hidden rounded-3xl border border-white/[0.09] bg-ink-900/60 p-5 shadow-panel backdrop-blur-xl">
                            <div className="pointer-events-none absolute inset-x-0 top-0 h-24 animate-scan bg-gradient-to-b from-transparent via-cyan-300/[0.05] to-transparent" />

                            <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
                                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-500">
                                    Architect_OS / 001
                                </span>
                                <span className="flex gap-1.5">
                                    <span className="h-1.5 w-1.5 rounded-full bg-slate-700" />
                                    <span className="h-1.5 w-1.5 rounded-full bg-slate-700" />
                                    <span className="h-1.5 w-1.5 rounded-full bg-cyan-300/70" />
                                </span>
                            </div>

                            <div className="relative mx-auto mt-7 flex h-48 w-48 items-center justify-center">
                                <div className="absolute inset-0 rounded-full border border-cyan-300/10" />
                                <div className="absolute inset-6 animate-spin rounded-full border border-dashed border-cyan-300/20 [animation-duration:24s]" />
                                <div className="absolute inset-12 rounded-full bg-cyan-300/[0.05] blur-2xl" />
                                <span className="relative animate-float text-[92px] leading-none drop-shadow-[0_16px_30px_rgba(0,0,0,0.55)]">
                                    🐱
                                </span>
                                <span className="absolute bottom-5 right-3 rounded-md border border-white/10 bg-ink-950/80 px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-cyan-200">
                                    Lv. 2
                                </span>
                            </div>

                            <div className="mt-7 space-y-4">
                                <div>
                                    <div className="mb-2 flex items-center justify-between font-mono text-[10px]">
                                        <span className="uppercase tracking-[0.16em] text-slate-500">
                                            Hunger
                                        </span>
                                        <span className="text-slate-300">72 / 100</span>
                                    </div>
                                    <div className="stat-bar">
                                        <div className="h-full w-[72%] rounded-full bg-gradient-to-r from-cyan-400 to-emerald-300" />
                                    </div>
                                </div>
                                <div>
                                    <div className="mb-2 flex items-center justify-between font-mono text-[10px]">
                                        <span className="uppercase tracking-[0.16em] text-slate-500">
                                            Happiness
                                        </span>
                                        <span className="text-slate-300">88 / 100</span>
                                    </div>
                                    <div className="stat-bar">
                                        <div className="h-full w-[88%] rounded-full bg-gradient-to-r from-amber-300 to-orange-400" />
                                    </div>
                                </div>
                            </div>

                            <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-4">
                                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">
                                    Balance
                                </span>
                                <span className="font-mono text-sm text-cyan-200">¥1,000.00</span>
                            </div>
                        </div>

                        <div className="mt-5 rounded-2xl border border-white/[0.07] bg-ink-950/50 p-4 font-mono text-[11px] leading-relaxed text-slate-500">
                            <p className="text-slate-600">// every schema is a habitat</p>
                            <p className="mt-2">
                                <span className="text-cyan-300/70">SELECT</span> architect, pet, balance
                            </p>
                            <p>
                                <span className="text-cyan-300/70">FROM</span> exchange
                            </p>
                            <p>
                                <span className="text-cyan-300/70">WHERE</span> hunger{' '}
                                <span className="text-amber-300/70">&gt;</span> 0;
                            </p>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
}
