import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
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
    is_mine?: boolean;
    sandbox_ready: boolean;
    is_daily?: boolean;
    is_competitive?: boolean;
    expires_at?: string | null;
    attempted?: boolean;
    can_attempt?: boolean;
}

interface PaginatedOrders {
    data: OrderSummary[];
    links: Array<{ url: string | null; label: string; active: boolean }>;
    total: number;
    current_page: number;
    last_page: number;
}

interface OrdersProps {
    orders: PaginatedOrders;
    filters: { q: string; difficulty: 'all' | 'easy' | 'hard'; status: 'all' | OrderSummary['status'] };
    daily: { id: number; title: string; reward: number; bonus_percent: number; bonus: number } | null;
}

const statusStyles: Record<OrderSummary['status'], string> = {
    pending: 'border-neutral-400/20 bg-neutral-400/[0.07] text-neutral-300',
    in_progress: 'border-[#c9a961]/25 bg-[#c9a961]/[0.08] text-[#e0cb96]',
    ready_for_queries: 'border-[#b8a9c9]/25 bg-[#b8a9c9]/[0.08] text-[#cfc3dd]',
    completed: 'border-[#9caf8e]/25 bg-[#9caf8e]/[0.08] text-[#b3c4a6]',
    failed: 'border-[#c98f87]/25 bg-[#c98f87]/[0.08] text-rose-200',
};

const STATUS_LABELS: Record<OrderSummary['status'], string> = {
    pending: 'ожидает',
    in_progress: 'в работе',
    ready_for_queries: 'готов к запросам',
    completed: 'выполнен',
    failed: 'провален',
};

const DIFFICULTY_LABELS: Record<OrderSummary['difficulty'], string> = {
    easy: 'легко',
    hard: 'сложно',
};

const difficultyStyles: Record<OrderSummary['difficulty'], string> = {
    easy: 'border-[#9caf8e]/25 bg-[#9caf8e]/[0.08] text-[#b3c4a6]',
    hard: 'border-[#c9a961]/25 bg-[#c9a961]/[0.08] text-[#e0cb96]',
};

function formatDeadline(value?: string | null): string | null {
    if (!value) return null;

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return null;

    return date.toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export default function Orders({ orders, filters, daily }: OrdersProps) {
    const [search, setSearch] = useState(filters.q ?? '');

    const applyFilters = (next: Partial<typeof filters>) => {
        const params: Record<string, string> = {};
        const merged = { ...filters, ...next };

        if (merged.q.trim() !== '') params.q = merged.q.trim();
        if (merged.difficulty !== 'all') params.difficulty = merged.difficulty;
        if (merged.status !== 'all') params.status = merged.status;

        router.get('/orders', params, { preserveState: true, preserveScroll: true, replace: true });
    };

    const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        applyFilters({ q: search });
    };

    return (
        <GameLayout
            title="Заказы"
            eyebrow="Доска заказов"
            subtitle="Изучите бриф клиента, постройте ER-диаграмму и сдайте схему, которая выдержит все ловушки."
            actions={
                <span className="rounded-full border border-[#c9a961]/20 bg-[#c9a961]/[0.07] px-3 py-1.5 font-sans text-[12px] uppercase tracking-[0.16em] text-[#e0cb96]">
                    {orders.total} заказов
                </span>
            }
        >
            <Head title="Заказы" />

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(300px,1fr)]">
                <section className="space-y-4">
                    <form onSubmit={submitSearch} className="flex flex-wrap items-center gap-2">
                        <input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Поиск по названию или брифу"
                            aria-label="Поиск заказов"
                            className="field-input min-h-[40px] max-w-sm py-2 text-xs"
                        />
                        <button type="submit" className="btn-ghost min-h-[40px] px-4 py-2 text-xs">
                            Найти
                        </button>
                        <select
                            value={filters.difficulty}
                            onChange={(event) => applyFilters({ difficulty: event.target.value as typeof filters.difficulty })}
                            className="field-input min-h-[40px] w-auto py-2 text-xs"
                            aria-label="Фильтр по сложности"
                        >
                            <option value="all">Любая сложность</option>
                            <option value="easy">Лёгкие</option>
                            <option value="hard">Сложные</option>
                        </select>
                        <select
                            value={filters.status}
                            onChange={(event) => applyFilters({ status: event.target.value as typeof filters.status })}
                            className="field-input min-h-[40px] w-auto py-2 text-xs"
                            aria-label="Фильтр по статусу"
                        >
                            <option value="all">Любой статус</option>
                            {Object.entries(STATUS_LABELS).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                            ))}
                        </select>
                        <span className="font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">
                            найдено: {orders.total}
                        </span>
                        {(filters.q !== '' || filters.difficulty !== 'all' || filters.status !== 'all') && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch('');
                                    router.get('/orders', {}, { preserveState: true, preserveScroll: true, replace: true });
                                }}
                                className="rounded px-2 py-1.5 font-sans text-[12px] uppercase tracking-[0.1em] text-neutral-500 hover:text-neutral-300"
                            >
                                сбросить
                            </button>
                        )}
                    </form>

                    {orders.data.length === 0 && (
                        <div className="panel px-6 py-16 text-center">
                            <h2 className="text-lg font-semibold text-white">
                                {filters.q !== '' || filters.difficulty !== 'all' || filters.status !== 'all'
                                    ? 'Ничего не нашлось'
                                    : 'Заказов пока нет.'}
                            </h2>
                            <p className="mx-auto mt-2 max-w-md text-sm text-neutral-500">
                                {filters.q !== '' || filters.difficulty !== 'all' || filters.status !== 'all'
                                    ? 'Попробуйте изменить запрос или сбросить фильтры.'
                                    : 'Биржа ещё не опубликовала брифы. Загляните позже.'}
                            </p>
                        </div>
                    )}

                    {orders.data.map((order) => (
                        <article key={order.id} className="panel overflow-hidden">
                            <div className="panel-header">
                                <div className="flex min-w-0 items-center gap-3">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#c9a961]/20 bg-[#c9a961]/[0.06] text-[#e0cb96]">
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
                                        <p className="mt-0.5 truncate font-sans text-[12px] uppercase tracking-[0.14em] text-neutral-500">
                                            {order.is_competitive
                                                ? (order.status === 'completed'
                                                    ? `выполнил ${order.owner ?? 'архитектор'}`
                                                    : 'срочный · первый сдавший')
                                                : (order.owner ?? 'не назначен')} · таблиц: {order.tables_count} ·
                                            ловушек: {order.traps_count}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex shrink-0 items-center gap-2">
                                    {order.is_competitive && (
                                        <span className="rounded-full border border-[#c98f87]/40 bg-[#b57d76]/[0.10] px-2.5 py-1 font-sans text-[12px] uppercase tracking-[0.14em] text-rose-200">
                                            срочный
                                        </span>
                                    )}
                                    <span
                                        className={`rounded-full border px-2.5 py-1 font-sans text-[12px] uppercase tracking-[0.14em] ${statusStyles[order.status]}`}
                                    >
                                        {STATUS_LABELS[order.status]}
                                    </span>
                                </div>
                            </div>

                            <div className="px-5 py-5 sm:px-6">
                                <p className="text-xs leading-relaxed text-neutral-400">
                                    {order.description}
                                </p>

                                <div className="mt-5 flex flex-wrap items-center gap-2">
                                    <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-1 font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-400">
                                        {formatYuan(order.reward)}
                                    </span>
                                    {order.is_daily && daily && (
                                        <span className="rounded-md border border-[#c9a961]/40 bg-[#c9a961]/[0.08] px-2 py-1 font-sans text-[12px] uppercase tracking-[0.12em] text-[#e0cb96]">
                                            {`заказ дня +${daily.bonus_percent}%`}
                                        </span>
                                    )}
                                    <span
                                        className={`rounded-md border px-2 py-1 font-sans text-[12px] uppercase tracking-[0.12em] ${difficultyStyles[order.difficulty]}`}
                                    >
                                        {DIFFICULTY_LABELS[order.difficulty]}
                                    </span>
                                    {order.is_competitive && order.expires_at && (
                                        <span className="rounded-md border border-[#b57d76]/30 bg-[#b57d76]/[0.08] px-2 py-1 font-sans text-[12px] uppercase tracking-[0.12em] text-rose-200">
                                            до {formatDeadline(order.expires_at)}
                                        </span>
                                    )}
                                    {order.has_schema && (
                                        <span className="rounded-md border border-[#c9a961]/20 bg-[#c9a961]/[0.06] px-2 py-1 font-sans text-[12px] uppercase tracking-[0.12em] text-[#e0cb96]">
                                            {order.is_competitive ? 'ваша попытка сохранена' : 'черновик сохранён'}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center justify-between gap-3 border-t border-white/[0.06] px-5 py-4 sm:px-6">
                                <span className="font-sans text-[12px] uppercase tracking-[0.14em] text-neutral-600">
                                    ER-конструктор
                                </span>
                                <div className="flex items-center gap-2">
                                    {order.status === 'completed' ? (
                                        <span className="rounded-md border border-[#9caf8e]/25 bg-[#9caf8e]/[0.08] px-3 py-2 font-sans text-[12px] uppercase tracking-[0.12em] text-[#b3c4a6]">
                                            заказ сдан
                                        </span>
                                    ) : order.is_competitive && !order.can_attempt && !order.sandbox_ready ? (
                                        <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-3 py-2 font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-500">
                                            заказ закрыт
                                        </span>
                                    ) : !order.is_competitive && !order.is_mine && order.owner ? (
                                        <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-3 py-2 font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-500">
                                            выполняет {order.owner}
                                        </span>
                                    ) : order.sandbox_ready ? (
                                        <>
                                            <Link
                                                href={`/orders/${order.id}/build`}
                                                className="btn-ghost px-3 py-2 text-xs"
                                            >
                                                Изменить схему
                                            </Link>
                                            <Link
                                                href={`/orders/${order.id}/terminal`}
                                                className="btn-primary px-4 py-2 text-xs"
                                            >
                                                Открыть терминал
                                            </Link>
                                        </>
                                    ) : (
                                        <Link
                                            href={`/orders/${order.id}/build`}
                                            className="btn-primary px-4 py-2 text-xs"
                                        >
                                            {order.is_competitive ? 'Участвовать' : 'Построить схему'}
                                        </Link>
                                    )}
                                </div>
                            </div>
                        </article>
                    ))}

                    {orders.last_page > 1 && (
                        <nav className="flex flex-wrap gap-2 pt-2" aria-label="Страницы заказов">
                            {orders.links.map((link, index) =>
                                link.url === null ? (
                                    <span
                                        key={index}
                                        className="rounded-md border border-white/[0.06] px-2.5 py-1.5 text-[12.5px] text-neutral-600"
                                    >
                                        {link.label.replace(/&laquo;/g, '«').replace(/&raquo;/g, '»')}
                                    </span>
                                ) : (
                                    <button
                                        key={index}
                                        type="button"
                                        onClick={() => router.get(link.url as string, {}, { preserveState: true, preserveScroll: true })}
                                        className={`rounded-md border px-2.5 py-1.5 text-[12.5px] ${
                                            link.active
                                                ? 'border-[#c9a961]/40 bg-[#c9a961]/10 text-[#e0cb96]'
                                                : 'border-white/[0.08] text-neutral-400 hover:text-white'
                                        }`}
                                    >
                                        {link.label.replace(/&laquo;/g, '«').replace(/&raquo;/g, '»')}
                                    </button>
                                ),
                            )}
                        </nav>
                    )}
                </section>

                <div className="space-y-5">
                    <section className="panel p-5 sm:p-6">
                        <p className="mono-label">Как оплачивается заказ</p>
                        <ul className="mt-4 space-y-4">
                            {[
                                ['Изучите бриф', 'Клиент перечисляет сущности и колонки, которые должна содержать база.'],
                                ['Соберите диаграмму', 'Перетащите таблицы на холст и соедините их связями.'],
                                ['Сдайте схему', 'Сохранённые черновики проходят автопроверку перед оплатой.'],
                            ].map(([title, copy], index) => (
                                <li key={title} className="flex gap-3">
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.025] font-sans text-[12px] text-[#e0cb96]/70">
                                        {String(index + 1).padStart(2, '0')}
                                    </span>
                                    <div>
                                        <p className="text-xs font-medium text-slate-200">{title}</p>
                                        <p className="mt-1 text-[12.5px] leading-relaxed text-neutral-500">
                                            {copy}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section className="panel p-5 sm:p-6">
                        <p className="mono-label">Правило биржи</p>
                        <p className="mt-3 text-xs leading-relaxed text-neutral-400">
                            Заказ оплачивается только тогда, когда развёрнутая схема покрывает все целевые
                            связи и не задевает ловушку, спрятанную в брифе.
                        </p>
                        <div className="mt-4 rounded-xl border border-white/[0.06] bg-ink-950/50 p-3 font-sans text-[12px] leading-relaxed text-neutral-500">
                            <span className="text-[#c9a961]/60">SELECT</span> reward{' '}
                            <span className="text-[#c9a961]/60">FROM</span> orders
                            <br />
                            <span className="text-[#c9a961]/60">WHERE</span> status ={' '}
                            <span className="text-[#9caf8e]/70">&apos;completed&apos;</span>;
                        </div>
                    </section>
                </div>
            </div>
        </GameLayout>
    );
}
