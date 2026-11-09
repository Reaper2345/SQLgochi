import { Head, Link } from '@inertiajs/react';
import GameLayout from '../Layouts/GameLayout';

export default function Orders() {
    return (
        <GameLayout
            title="Orders"
            eyebrow="Contract board"
            subtitle="Client blueprints will appear here. Study the schema, avoid the traps and deliver a clean database."
            actions={
                <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-slate-500">
                    Board offline
                </span>
            }
        >
            <Head title="Orders" />

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(300px,1fr)]">
                <section className="panel relative overflow-hidden">
                    <div className="panel-header">
                        <span className="mono-label">Available contracts</span>
                        <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-600">
                            0 / 0
                        </span>
                    </div>

                    <div className="relative px-6 py-16 text-center sm:py-20">
                        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(34,211,238,0.06),transparent_18rem)]" />
                        <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-dashed border-cyan-300/20 bg-cyan-300/[0.04] text-cyan-200/70">
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="h-7 w-7"
                                aria-hidden="true"
                            >
                                <path d="M8 4.5h8a1.5 1.5 0 0 1 1.5 1.5v14l-2.25-1.5L13 20l-2.5-1.5L8.5 20V6A1.5 1.5 0 0 1 10 4.5Z" />
                                <path d="M10.5 9h3M10.5 12.5h3" />
                            </svg>
                        </div>
                        <h2 className="relative mt-5 text-lg font-semibold text-white">
                            The contract board is being wired.
                        </h2>
                        <p className="relative mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
                            Two seed contracts are already in the database. The ER builder
                            and order workflow arrive in the next build.
                        </p>
                        <Link href="/dashboard" className="btn-ghost relative mt-6">
                            Back to dashboard
                        </Link>
                    </div>

                    <div className="border-t border-white/[0.06] px-5 py-4 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-600 sm:px-6">
                        Target schema · trap blocks · reward
                    </div>
                </section>

                <div className="space-y-5">
                    <section className="panel p-5 sm:p-6">
                        <p className="mono-label">Coming next</p>
                        <ul className="mt-4 space-y-4">
                            {[
                                ['Contract brief', 'Read the client requirements and inspect the target schema.'],
                                ['ER workspace', 'Build tables and relationships in the visual editor.'],
                                ['Schema check', 'Deploy the design and see which trap blocks survived.'],
                            ].map(([title, copy], index) => (
                                <li key={title} className="flex gap-3">
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.025] font-mono text-[9px] text-cyan-200/70">
                                        {String(index + 1).padStart(2, '0')}
                                    </span>
                                    <div>
                                        <p className="text-xs font-medium text-slate-200">
                                            {title}
                                        </p>
                                        <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                                            {copy}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section className="panel p-5 sm:p-6">
                        <p className="mono-label">Exchange rule</p>
                        <p className="mt-3 text-xs leading-relaxed text-slate-400">
                            A contract is only paid when the deployed schema resolves every
                            target relation without triggering a trap block.
                        </p>
                        <div className="mt-4 rounded-xl border border-white/[0.06] bg-ink-950/50 p-3 font-mono text-[10px] leading-relaxed text-slate-500">
                            <span className="text-cyan-300/60">SELECT</span> reward{' '}
                            <span className="text-cyan-300/60">FROM</span> orders
                            <br />
                            <span className="text-cyan-300/60">WHERE</span> status ={' '}
                            <span className="text-emerald-300/70">&apos;completed&apos;</span>;
                        </div>
                    </section>
                </div>
            </div>
        </GameLayout>
    );
}
