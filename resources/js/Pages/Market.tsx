import { Head, usePage } from '@inertiajs/react';
import GameLayout from '../Layouts/GameLayout';
import type { SharedProps } from '../types';
import { formatYuan } from '../lib/utils';

const categories = [
    {
        title: 'Food',
        copy: 'Keep hunger in the green. Every meal buys your companion another day.',
        accent: 'border-emerald-300/15 bg-emerald-300/[0.04] text-emerald-200',
        icon: (
            <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
                aria-hidden="true"
            >
                <path d="M6 3v8M9 3v8M6 7h3M7.5 11v10" />
                <path d="M16 3c2.2 0 3.5 1.8 3.5 4.5S18 12 16 12v9" />
            </svg>
        ),
    },
    {
        title: 'Skills',
        copy: 'Unlock query macros and passive perks for future contracts.',
        accent: 'border-cyan-300/15 bg-cyan-300/[0.04] text-cyan-200',
        icon: (
            <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
                aria-hidden="true"
            >
                <path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z" />
                <path d="m4 7.5 8 4.5 8-4.5M12 12v9" />
            </svg>
        ),
    },
    {
        title: 'Cosmetics',
        copy: 'Hats, glasses and collars. Style is a separate kind of currency.',
        accent: 'border-amber-300/15 bg-amber-300/[0.04] text-amber-200',
        icon: (
            <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
                aria-hidden="true"
            >
                <path d="M4 18h16M6 18V9a6 6 0 0 1 12 0v9" />
                <path d="M9 9h6" />
            </svg>
        ),
    },
];

export default function Market() {
    const { auth } = usePage<SharedProps>().props;
    const balance = auth.user?.balance ?? 0;

    return (
        <GameLayout
            title="Market"
            eyebrow="Companion supplies"
            subtitle="Food, skills and cosmetics will live here. The shelves are being stocked for a later build."
            actions={
                <span className="rounded-full border border-amber-300/15 bg-amber-300/[0.05] px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-amber-200/80">
                    Coming soon
                </span>
            }
        >
            <Head title="Market" />

            <section className="panel mb-5 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div>
                    <p className="mono-label">Wallet available for purchases</p>
                    <p className="mt-2 text-2xl font-semibold tracking-tight text-white">
                        {formatYuan(balance)}
                    </p>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-600" />
                    Checkout locked
                </div>
            </section>

            <div className="grid gap-5 md:grid-cols-3">
                {categories.map((category, index) => (
                    <section
                        key={category.title}
                        className="panel group relative overflow-hidden p-5 sm:p-6"
                    >
                        <div className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-white/[0.02] blur-2xl transition group-hover:bg-white/[0.04]" />
                        <div className="relative flex items-start justify-between">
                            <span
                                className={`flex h-10 w-10 items-center justify-center rounded-xl border ${category.accent}`}
                            >
                                {category.icon}
                            </span>
                            <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-600">
                                0{index + 1}
                            </span>
                        </div>
                        <h2 className="relative mt-5 text-base font-semibold text-white">
                            {category.title}
                        </h2>
                        <p className="relative mt-2 min-h-[60px] text-xs leading-relaxed text-slate-500">
                            {category.copy}
                        </p>
                        <button
                            type="button"
                            disabled
                            className="btn mt-5 w-full border border-white/[0.07] bg-white/[0.025] text-xs text-slate-600"
                        >
                            Browse {category.title.toLowerCase()}
                        </button>
                    </section>
                ))}
            </div>

            <section className="panel mt-5 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.025] text-slate-500">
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
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 8v4M12 16h.01" />
                        </svg>
                    </span>
                    <div>
                        <p className="text-xs font-medium text-slate-300">
                            Inventory and pet skins are already modeled.
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                            Purchasing, equipping and stock rotation will be connected in
                            the market build.
                        </p>
                    </div>
                </div>
                <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.16em] text-slate-600">
                    market // pending
                </span>
            </section>
        </GameLayout>
    );
}
