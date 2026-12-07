import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

const reportUrl = 'https://t.me/XIVIVIDE_PromptEngineering';
const reportLabel = 'Поддержка: @XIVIVIDE_PromptEngineering';

interface AuthLayoutProps {
    title: string;
    subtitle: string;
    eyebrow?: string;
    children: ReactNode;
}

export default function AuthLayout({
    title,
    subtitle,
    eyebrow = 'Защищённый терминал',
    children,
}: AuthLayoutProps) {
    return (
        <div className="auth-bg relative flex min-h-screen flex-col overflow-hidden">
            <div className="pointer-events-none absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-[#c9a961]/[0.06] blur-3xl" />
            <div className="pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-[#c9a961]/[0.05] blur-3xl" />

            <div className="relative mx-auto grid w-full max-w-7xl flex-1 lg:grid-cols-[1.02fr_0.98fr]">
                <section className="flex flex-col px-5 py-6 sm:px-10 sm:py-8 lg:px-14 lg:py-9">
                    <header>
                        <Link href="/" className="inline-flex items-center gap-3">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#c9a961]/25 bg-[#c9a961]/[0.08] text-[#e0cb96] shadow-glow">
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
                                <span className="block font-sans text-[12px] uppercase tracking-[0.24em] text-neutral-500">
                                    Биржа архитекторов
                                </span>
                            </span>
                        </Link>
                    </header>

                    <div className="flex flex-1 items-center py-10 sm:py-14">
                        <div className="w-full max-w-[420px]">
                            <div className="flex items-center gap-2.5">
                                <span className="h-1 w-1 rounded-full bg-[#c9a961] shadow-[0_0_10px_rgba(201,169,97,0.9)]" />
                                <p className="mono-label text-[#c9a961]/70">{eyebrow}</p>
                            </div>
                            <h1 className="mt-4 text-[2rem] font-semibold leading-[1.15] tracking-tight text-white sm:text-[2.5rem]">
                                {title}
                            </h1>
                            <p className="mt-3 max-w-sm text-sm leading-relaxed text-neutral-400">
                                {subtitle}
                            </p>

                            <div className="mt-8">{children}</div>
                        </div>
                    </div>

                    <footer className="flex flex-col gap-2 border-t border-white/[0.06] pt-5 text-[12.5px] text-neutral-600 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <p>SQL Tamagotchi · build 0.1</p>
                            <a href="/rules" className="text-[#e0cb96]/80 transition hover:text-[#e0cb96]">
                                Правила биржи
                            </a>
                        </div>
                        <a
                            href={reportUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-[36px] w-fit items-center py-1 transition hover:text-neutral-300"
                        >
                            {reportLabel}
                        </a>
                    </footer>
                </section>

                <aside className="relative hidden border-l border-white/[0.07] lg:flex lg:flex-col lg:justify-center lg:px-12 xl:px-16">
                    <div className="absolute inset-0 bg-gradient-to-b from-[#c9a961]/[0.025] via-transparent to-transparent" />

                    <div className="relative">
                        <div className="flex items-center justify-between">
                            <p className="mono-label text-neutral-500">Живой образец</p>
                            <span className="flex items-center gap-1.5 rounded-full border border-[#9caf8e]/15 bg-[#9caf8e]/[0.05] px-2.5 py-1 font-sans text-[12px] uppercase tracking-[0.18em] text-[#b3c4a6]/80">
                                <span className="h-1 w-1 rounded-full bg-[#9caf8e]" />
                                Стабильно
                            </span>
                        </div>

                        <div className="relative mt-4 overflow-hidden rounded-3xl border border-white/[0.09] bg-ink-900/60 p-5 shadow-panel backdrop-blur-xl">
                            <div className="pointer-events-none absolute inset-x-0 top-0 h-24 animate-scan bg-gradient-to-b from-transparent via-[#c9a961]/[0.05] to-transparent" />

                            <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
                                <span className="font-sans text-[12px] uppercase tracking-[0.22em] text-neutral-500">
                                    Architect_OS / 001
                                </span>
                                <span className="flex gap-1.5">
                                    <span className="h-1.5 w-1.5 rounded-full bg-neutral-700" />
                                    <span className="h-1.5 w-1.5 rounded-full bg-neutral-700" />
                                    <span className="h-1.5 w-1.5 rounded-full bg-[#c9a961]/70" />
                                </span>
                            </div>

                            <div className="relative mx-auto mt-7 flex h-48 w-48 items-center justify-center">
                                <div className="absolute inset-0 rounded-full border border-[#c9a961]/10" />
                                <div className="absolute inset-6 animate-spin rounded-full border border-dashed border-[#c9a961]/20 [animation-duration:24s]" />
                                <div className="absolute inset-12 rounded-full bg-[#c9a961]/[0.05] blur-2xl" />
                                <span className="relative animate-float text-[92px] leading-none drop-shadow-[0_16px_30px_rgba(0,0,0,0.55)]">
                                    🐱
                                </span>
                                <span className="absolute bottom-5 right-3 rounded-md border border-white/10 bg-ink-950/80 px-2 py-1 font-sans text-[12px] uppercase tracking-wider text-[#e0cb96]">
                                    Lv. 2
                                </span>
                            </div>

                            <div className="mt-7 space-y-4">
                                <div>
                                    <div className="mb-2 flex items-center justify-between font-sans text-[12px]">
                                        <span className="uppercase tracking-[0.16em] text-neutral-500">
                                            Сытость
                                        </span>
                                        <span className="text-neutral-300">72 / 100</span>
                                    </div>
                                    <div className="stat-bar">
                                        <div className="h-full w-[72%] rounded-full bg-gradient-to-r from-[#c9a961] to-[#9caf8e]" />
                                    </div>
                                </div>
                                <div>
                                    <div className="mb-2 flex items-center justify-between font-sans text-[12px]">
                                        <span className="uppercase tracking-[0.16em] text-neutral-500">
                                            Настроение
                                        </span>
                                        <span className="text-neutral-300">88 / 100</span>
                                    </div>
                                    <div className="stat-bar">
                                        <div className="h-full w-[88%] rounded-full bg-gradient-to-r from-[#c9a961] to-[#8a7442]" />
                                    </div>
                                </div>
                            </div>

                            <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-4">
                                <span className="font-sans text-[12px] uppercase tracking-[0.16em] text-neutral-500">
                                    Баланс
                                </span>
                                <span className="font-sans text-sm text-[#e0cb96]">¥1,000.00</span>
                            </div>
                        </div>

                        <div className="mt-5 rounded-2xl border border-white/[0.07] bg-ink-950/50 p-4 font-sans text-[12.5px] leading-relaxed text-neutral-500">
                            <p className="text-neutral-600">// каждая схема — это дом</p>
                            <p className="mt-2">
                                <span className="text-[#c9a961]/70">SELECT</span> architect, pet, balance
                            </p>
                            <p>
                                <span className="text-[#c9a961]/70">FROM</span> exchange
                            </p>
                            <p>
                                <span className="text-[#c9a961]/70">WHERE</span> hunger{' '}
                                <span className="text-[#c9a961]/70">&gt;</span> 0;
                            </p>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
}
