import { Head, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import GameLayout from '../../Layouts/GameLayout';
import NumericInput from '../../Components/NumericInput';
import type { SharedProps } from '../../types';

interface AdminOrder {
    id: number;
    title: string;
    description: string;
    reward: number;
    difficulty: 'easy' | 'hard';
    status: 'pending' | 'in_progress' | 'ready_for_queries' | 'completed' | 'failed';
    owner: string | null;
    tables_count: number;
    traps_count: number;
    target_schema: { tables?: unknown[] };
    trap_blocks: unknown[];
    created_at: string | null;
}

const STATUSES: Array<[AdminOrder['status'], string]> = [
    ['pending', 'Ожидает'],
    ['in_progress', 'В работе'],
    ['ready_for_queries', 'Готов к запросам'],
    ['completed', 'Выполнен'],
    ['failed', 'Провален'],
];

const EMPTY_SCHEMA = JSON.stringify(
    {
        tables: [
            {
                name: 'items',
                columns: [
                    { name: 'id', type: 'bigint' },
                    { name: 'title', type: 'varchar(255)' },
                ],
            },
        ],
    },
    null,
    2,
);

const empty = {
    title: '',
    description: '',
    reward: '500',
    difficulty: 'easy' as 'easy' | 'hard',
    status: 'pending' as AdminOrder['status'],
    target_schema: EMPTY_SCHEMA,
    trap_blocks: '[]',
};

export default function AdminOrders({ orders }: { orders: AdminOrder[] }) {
    const { flash, errors } = usePage<SharedProps & { errors?: Record<string, string> }>().props;
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<AdminOrder | null>(null);
    const [form, setForm] = useState({ ...empty });

    // Фокус-ловушка: Esc закрывает, Tab ходит по полям модалки.
    useEffect(() => {
        if (!open) return;

        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);

                return;
            }

            if (event.key !== 'Tab') return;

            const modal = document.querySelector<HTMLElement>('[data-modal="order"]');
            const nodes = modal
                ? [...modal.querySelectorAll<HTMLElement>('button, input, select, textarea')].filter(
                      (el) => !el.hasAttribute('disabled'),
                  )
                : [];

            if (nodes.length === 0) return;

            const first = nodes[0];
            const last = nodes[nodes.length - 1];

            if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            } else if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            }
        };

        document.addEventListener('keydown', onKey);

        return () => document.removeEventListener('keydown', onKey);
    }, [open]);

    const openCreate = () => {
        setEditing(null);
        setForm({ ...empty });
        setOpen(true);
    };

    const openEdit = (order: AdminOrder) => {
        setEditing(order);
        setForm({
            title: order.title,
            description: order.description,
            reward: String(Math.round(order.reward)),
            difficulty: order.difficulty,
            status: order.status,
            target_schema: JSON.stringify(order.target_schema, null, 2),
            trap_blocks: JSON.stringify(order.trap_blocks ?? [], null, 2),
        });
        setOpen(true);
    };

    const save = () => {
        const payload = { ...form, reward: Number(form.reward) };

        if (editing) {
            router.put(`/admin/orders/${editing.id}`, payload, {
                preserveScroll: true,
                onSuccess: () => setOpen(false),
            });
        } else {
            router.post('/admin/orders', payload, {
                preserveScroll: true,
                onSuccess: () => setOpen(false),
            });
        }
    };

    return (
        <GameLayout
            title="Заказы"
            eyebrow="Админ"
            subtitle="Брифы, целевые схемы и ловушки. Таблицы и колонки — на английском, тексты — на русском."
        >
            <Head title="Админ · заказы" />

            {flash.success && (
                <div className="mb-4 rounded-xl border border-[#c9a961]/30 bg-[#c9a961]/[0.08] px-4 py-3 text-sm text-[#e0cb96]">
                    {flash.success}
                </div>
            )}
            {flash.error && (
                <div className="mb-4 rounded-xl border border-[#c98f87]/35 bg-[#c98f87]/[0.10] px-4 py-3 text-sm text-rose-200">
                    {flash.error}
                </div>
            )}

            {Object.keys(errors).length > 0 && (
                <div className="mb-4 rounded-xl border border-[#c98f87]/35 bg-[#c98f87]/[0.10] px-4 py-3 text-sm text-rose-200">
                    {Object.values(errors).map((error) => <p key={error}>{error}</p>)}
                </div>
            )}

            <button type="button" onClick={openCreate} className="btn-primary mb-4 px-4 py-2 text-xs">
                Добавить заказ
            </button>

            <div className="panel overflow-x-auto">
                <table aria-label="Заказы" className="w-full min-w-[860px] text-sm">
                    <thead className="bg-white/[0.02] font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">
                        <tr>
                            <th scope="col" className="px-4 py-3 text-left">Заказ</th>
                            <th scope="col" className="px-4 py-3">Сложность</th>
                            <th scope="col" className="px-4 py-3">Награда</th>
                            <th scope="col" className="px-4 py-3">Статус</th>
                            <th scope="col" className="px-4 py-3">Схема</th>
                            <th scope="col" className="px-4 py-3">Исполнитель</th>
                            <th scope="col" className="px-4 py-3" />
                        </tr>
                    </thead>
                    <tbody>
                        {orders.map((order) => (
                            <tr key={order.id} className="border-t border-white/[0.06]">
                                <td className="px-4 py-3">
                                    <p className="text-white">{order.title}</p>
                                    <p className="mt-1 line-clamp-1 text-xs text-neutral-500">{order.description}</p>
                                </td>
                                <td className="px-4 py-3 text-center">
                                    <span
                                        className={`rounded-full border px-2 py-0.5 font-sans text-[12px] uppercase tracking-[0.12em] ${
                                            order.difficulty === 'hard'
                                                ? 'border-[#c9a961]/40 text-[#e0cb96]'
                                                : 'border-[#9caf8e]/30 text-[#b3c4a6]'
                                        }`}
                                    >
                                        {order.difficulty === 'hard' ? 'сложный' : 'лёгкий'}
                                    </span>
                                </td>
                                <td className="px-4 py-3 text-center text-[#e0cb96]">{Math.round(order.reward)} ¥</td>
                                <td className="px-4 py-3 text-center text-neutral-400">
                                    {STATUSES.find(([value]) => value === order.status)?.[1] ?? order.status}
                                </td>
                                <td className="px-4 py-3 text-center text-neutral-500">
                                    {order.tables_count} табл. · {order.traps_count} лов.
                                </td>
                                <td className="px-4 py-3 text-center text-neutral-500">{order.owner ?? '—'}</td>
                                <td className="px-4 py-3 text-right whitespace-nowrap">
                                    <button className="inline-flex min-h-[32px] items-center rounded px-1.5 py-1 text-xs text-[#e0cb96]" onClick={() => openEdit(order)}>
                                        Изменить
                                    </button>
                                    <button
                                        className="ml-2 inline-flex min-h-[32px] items-center rounded px-1.5 py-1 text-xs text-[#c98f87]"
                                        onClick={() =>
                                            window.confirm('Удалить заказ?') &&
                                            router.delete(`/admin/orders/${order.id}`, { preserveScroll: true })
                                        }
                                    >
                                        Удалить
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {orders.length === 0 && (
                            <tr>
                                <td colSpan={7} className="px-4 py-10 text-center text-neutral-500">
                                    Заказов пока нет — создайте первый.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {open && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
                    data-modal="order"
                    role="dialog"
                    aria-modal="true"
                >
                    <div className="panel max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6">
                        <div className="mb-4 flex items-start justify-between gap-3">
                            <h2 className="font-display text-xl">{editing ? 'Редактировать заказ' : 'Новый заказ'}</h2>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                className="text-neutral-500 hover:text-white"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="space-y-3">
                            <label className="block">
                                <span className="field-label">Название</span>
                                <input
                                    className="field-input"
                                    value={form.title}
                                    onChange={(event) => setForm({ ...form, title: event.target.value })}
                                />
                            </label>

                            <label className="block">
                                <span className="field-label">Бриф для игрока</span>
                                <textarea
                                    className="field-input"
                                    rows={4}
                                    value={form.description}
                                    onChange={(event) => setForm({ ...form, description: event.target.value })}
                                />
                            </label>

                            <div className="grid gap-3 sm:grid-cols-3">
                                <label className="block">
                                    <span className="field-label">Награда, ¥</span>
                                    <NumericInput
                                        className="field-input"
                                        value={String(form.reward)}
                                        onValueChange={(value) => setForm({ ...form, reward: value })}
                                        min={1}
                                        max={1000000}
                                    />
                                </label>
                                <label className="block">
                                    <span className="field-label">Сложность</span>
                                    <select
                                        className="field-input"
                                        value={form.difficulty}
                                        onChange={(event) =>
                                            setForm({ ...form, difficulty: event.target.value as 'easy' | 'hard' })
                                        }
                                    >
                                        <option value="easy">Лёгкий</option>
                                        <option value="hard">Сложный</option>
                                    </select>
                                </label>
                                {editing && (
                                    <label className="block">
                                        <span className="field-label">Статус</span>
                                        <select
                                            className="field-input"
                                            value={form.status}
                                            onChange={(event) =>
                                                setForm({ ...form, status: event.target.value as AdminOrder['status'] })
                                            }
                                        >
                                            {STATUSES.map(([value, label]) => (
                                                <option key={value} value={value}>
                                                    {label}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                )}
                            </div>

                            <label className="block">
                                <span className="field-label">Целевая схема (JSON: tables → columns)</span>
                                <textarea
                                    className="field-input font-mono text-[12.5px]"
                                    rows={14}
                                    value={form.target_schema}
                                    onChange={(event) => setForm({ ...form, target_schema: event.target.value })}
                                />
                            </label>

                            <label className="block">
                                <span className="field-label">Ловушки (JSON-массив, можно [])</span>
                                <textarea
                                    className="field-input font-mono text-[12.5px]"
                                    rows={7}
                                    value={form.trap_blocks}
                                    onChange={(event) => setForm({ ...form, trap_blocks: event.target.value })}
                                />
                            </label>

                            {errors && Object.keys(errors).length > 0 && (
                                <ul className="space-y-1 rounded-lg border border-[#c98f87]/35 bg-[#c98f87]/[0.08] px-3 py-2 text-[12.5px] text-rose-200">
                                    {Object.entries(errors).map(([field, message]) => (
                                        <li key={field}>{message}</li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                className="btn-ghost px-4 py-2 text-xs"
                            >
                                Отмена
                            </button>
                            <button type="button" onClick={save} className="btn-primary px-4 py-2 text-xs">
                                Сохранить
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </GameLayout>
    );
}
