import { Head, router, useForm } from '@inertiajs/react';
import GameLayout from '../Layouts/GameLayout';

interface MacroItem {
    id: number;
    name: string;
    action: string;
    action_label: string;
    created_at: string | null;
}

interface ActionOption {
    value: string;
    label: string;
}

interface MacrosProps {
    macros: MacroItem[];
    actions: ActionOption[];
}

export default function Macros({ macros, actions }: MacrosProps) {
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        action: actions[0]?.value ?? 'feed',
    });

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        post('/macros', {
            preserveScroll: true,
            onSuccess: () => reset('name'),
        });
    };

    const runMacro = (macro: MacroItem) =>
        router.post(`/macros/${macro.id}/run`, {}, { preserveScroll: true });

    const deleteMacro = (macro: MacroItem) =>
        router.delete(`/macros/${macro.id}`, { preserveScroll: true });

    return (
        <GameLayout
            title="Макросы"
            eyebrow="Автоматизация"
            subtitle="Сохранённые routines питомца: один клик запускает действие — без SQL и без skill check."
            actions={
                <span className="rounded-full border border-[#c9a961]/20 bg-[#c9a961]/[0.07] px-3 py-1.5 font-sans text-[12px] uppercase tracking-[0.16em] text-[#e0cb96]">
                    {macros.length} сохранено
                </span>
            }
        >
            <Head title="Макросы" />

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)]">
                <section className="space-y-4">
                    {macros.length === 0 && (
                        <div className="panel px-6 py-16 text-center">
                            <h2 className="text-lg font-semibold text-white">Макросов пока нет.</h2>
                            <p className="mx-auto mt-2 max-w-md text-sm text-neutral-500">
                                Сохраните рутину и запускайте её одним кликом — удобно, когда питомец голоден, а вы в запросе.
                            </p>
                        </div>
                    )}

                    {macros.map((macro) => (
                        <article
                            key={macro.id}
                            className="panel flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                        >
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#c9a961]/20 bg-[#c9a961]/[0.06] text-[#e0cb96]">
                                        <svg
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.8"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            className="h-3.5 w-3.5"
                                            aria-hidden="true"
                                        >
                                            <path d="M4 5.5h7l2 2h7v11H4z" />
                                            <path d="M8 13h8" />
                                        </svg>
                                    </span>
                                    <p className="truncate text-sm font-semibold text-white">
                                        {macro.name}
                                    </p>
                                </div>
                                <p className="mt-1 font-sans text-[12px] uppercase tracking-[0.14em] text-neutral-500">
                                    {macro.action_label} · {macro.action}
                                </p>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => runMacro(macro)}
                                    className="btn-primary px-3.5 py-2 text-xs"
                                >
                                    Запустить
                                </button>
                                <button
                                    type="button"
                                    onClick={() => deleteMacro(macro)}
                                    className="btn-quiet rounded-lg px-3 py-2 text-xs text-neutral-500 hover:text-[#c98f87]"
                                >
                                    Удалить
                                </button>
                            </div>
                        </article>
                    ))}
                </section>

                <section className="panel h-fit p-5 sm:p-6">
                    <p className="mono-label">Новый макрос</p>
                    <form onSubmit={submit} className="mt-4 space-y-4">
                        <div>
                            <label htmlFor="macro-name" className="field-label">
                                Название
                            </label>
                            <input
                                id="macro-name"
                                value={data.name}
                                onChange={(event) => setData('name', event.target.value)}
                                placeholder="Кормить кота"
                                className="field-input"
                                maxLength={60}
                                required
                            />
                            {errors.name && <p className="field-error">{errors.name}</p>}
                        </div>

                        <div>
                            <label htmlFor="macro-action" className="field-label">
                                Действие
                            </label>
                            <select
                                id="macro-action"
                                value={data.action}
                                onChange={(event) => setData('action', event.target.value)}
                                className="field-input"
                            >
                                {actions.map((action) => (
                                    <option key={action.value} value={action.value}>
                                        {action.label}
                                    </option>
                                ))}
                            </select>
                            {errors.action && <p className="field-error">{errors.action}</p>}
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="btn-primary w-full py-2.5 text-xs"
                        >
                            {processing ? 'Сохраняем…' : 'Сохранить макрос'}
                        </button>
                    </form>

                    <p className="mt-4 border-t border-white/[0.06] pt-3 text-[12px] leading-relaxed text-neutral-600">
                        Макрос выполняет действие с фиксированным результатом «хорошо». Идеальное кормление — только вручную: попадите в зелёную зону.
                    </p>
                </section>
            </div>
        </GameLayout>
    );
}
