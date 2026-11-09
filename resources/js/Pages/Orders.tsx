import { Head, Link } from '@inertiajs/react';
import GameLayout from '../Layouts/GameLayout';
import { formatYuan } from '../lib/utils';

export interface OrderSummary {
    id: number;
    title: string;
    description: string;
    reward: number;
    difficulty: 'easy' | 'hard';
    status: 'pending' | 'in_progress' | 'ready_for_queries' | 'completed' | 'failed';
    owner: string | null;
    tables_count: number;
    traps_count: number;
    has_schema: boolean;
    sandbox_ready: boolean;
}

interface OrdersProps {
    orders: OrderSummary[];
}

const statusStyles: Record<OrderSummary['status'], string> = {
    pending: 'border-slate-400/20 bg-slate-400/[0.07] text-slate-300',
    in_progress: 'border-cyan-300/25 bg-cyan-300/[0.08] text-cyan-200',
    ready_for_queries: 'border-violet-300/25 bg-violet-300/[0.08] text-violet-200',
    completed: 'border-emerald-300/25 bg-emerald-300/[0.08] text-emerald-200',
    failed: 'border-rose-300/25 bg-rose-300/[0.08] text-rose-200',
};

const difficultyStyles: Record<OrderSummary['difficulty'], string> = {
    easy: 'border-emerald-300/25 bg-emerald-300/[0.08] text-emerald-200',
    hard: 'border-amber-300/25 bg-amber-300/[0.08] text-amber-200',
};

export default function Orders({ orders }: OrdersProps) {
    return (
        <GameLayout
            title="Orders"
            eyebrow="Contract board"
            subtitle="Study the client blueprint, build the entity diagram and ship a schema that survives every trap."
            actions={
                <span className="rounded-full border border-cyan-300/20 bg-cyan-300/[0.07] px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-cyan-200">
                    {orders.length} open contract{orders.length === 1 ? '' : 's'}
                </span>
            }
        >
            <Head title="Orders" />

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(300px,1fr)]">
                <section className="space-y-4">
                    {orders.length === 0 && (
                        <div className="panel px-6 py-16 text-center">
                            <h2 className="text-lg font-semibold text-white">No contracts yet.</h2>
                            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                                The exchange has not published any blueprints. Check back soon.
                            </p>
                        </div>
                    )}

                    {orders.map((order) => (
                        <article key={order.id} className="panel overflow-hidden">
                            <div className="panel-header">
                                <div className="flex min-w-0 items-center gap-3">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-cyan-300/20 bg-cyan-300/[0.06] text-cyan-200">
                                        <svg
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.6"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        >
                                            <ellipse cx="12" cy="5.5" rx="7" ry="3" />
                                            <path d="M5 5.5v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
                                            <path d="M5 11.5v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
                                        </svg>
                                    </span>
                                    <div className="min-w-0">
                                        <h2 className="truncate text-sm font-semibold text-white">
                                            {order.title}
                                        </h2>
                                        <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">
                                            {order.owner ?? 'unassigned'} · {order.tables_count} target
                                            tables · {order.traps_count} hazards
                                        </p>
                                    </div>
                                </div>
                                <span
                                    className={`shrink-0 rounded-full border px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em] ${statusStyles[order.status]}`}
                                >
                                    {order.status.replace(/_/g, ' ')}
                                </span>
                            </div>

                            <div className="px-5 py-5 sm:px-6">
                                <p className="text-xs leading-relaxed text-slate-400">
                                    {order.description}
                                </p>

                                <div className="mt-5 flex flex-wrap items-center gap-2">
                                    <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-slate-400">
                                        {formatYuan(order.reward)}
                                    </span>
                                    <span
                                        className={`rounded-md border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] ${difficultyStyles[order.difficulty]}`}
                                    >
                                        {order.difficulty}
                                    </span>
                                    {order.has_schema && (
                                        <span className="rounded-md border border-cyan-300/20 bg-cyan-300/[0.06] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-cyan-200">
                                            draft saved
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center justify-between gap-3 border-t border-white/[0.06] px-5 py-4 sm:px-6">
                                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-600">
                                    ER workspace
                                </span>
                                <div className="flex items-center gap-2">
                                    {order.sandbox_ready ? (
                                        <>
                                            <Link
                                                href={`/orders/${order.id}/build`}
                                                className="btn-ghost px-3 py-2 text-xs"
                                            >
                                                Edit schema
                                            </Link>
                                            <Link
                                                href={`/orders/${order.id}/terminal`}
                                                className="btn-primary px-4 py-2 text-xs"
                                            >
                                                Open terminal
                                            </Link>
                                        </>
                                    ) : (
                                        <Link
                                            href={`/orders/${order.id}/build`}
                                            className="btn-primary px-4 py-2 text-xs"
                                        >
                                            Build schema
                                        </Link>
                                    )}
                                </div>
                            </div>
                        </article>
                    ))}
                </section>

                <div className="space-y-5">
                    <section className="panel p-5 sm:p-6">
                        <p className="mono-label">How a contract pays</p>
                        <ul className="mt-4 space-y-4">
                            {[
                                ['Read the brief', 'The client lists the entities and columns the database must hold.'],
                                ['Draft the diagram', 'Drag tables onto the canvas and wire the relations between them.'],
                                ['Ship the schema', 'Saved drafts wait for the automated review before payout.'],
                            ].map(([title, copy], index) => (
                                <li key={title} className="flex gap-3">
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.025] font-mono text-[9px] text-cyan-200/70">
                                        {String(index + 1).padStart(2, '0')}
                                    </span>
                                    <div>
                                        <p className="text-xs font-medium text-slate-200">{title}</p>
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
                            A contract is only paid when the deployed schema resolves every target
                            relation without triggering a hazard that was hiding in the blueprint.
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
