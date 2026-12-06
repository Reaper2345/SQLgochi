import { Head, Link, router } from '@inertiajs/react';
import Editor from '@monaco-editor/react';
import { useCallback, useMemo, useState } from 'react';
import GameLayout from '../../Layouts/GameLayout';
import type { QueryExample, QueryResult, TerminalOrder } from '../../types/builder';

interface TerminalProps {
    order: TerminalOrder;
    sandbox: string;
    examples: QueryExample[];
}

function csrfToken(): string {
    return (
        document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? ''
    );
}

function cellValue(value: unknown): string {
    if (value === null || value === undefined) {
        return 'NULL';
    }

    if (typeof value === 'object') {
        return JSON.stringify(value);
    }

    return String(value);
}

export default function Terminal({ order, sandbox, examples }: TerminalProps) {
    const [sql, setSql] = useState(() => examples[0]?.sql ?? 'SELECT * FROM books;');
    const [result, setResult] = useState<QueryResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [running, setRunning] = useState(false);
    const [elapsed, setElapsed] = useState<number | null>(null);
    const [completing, setCompleting] = useState(false);

    const tables = order.target_schema?.tables ?? [];

    const completeOrder = useCallback(() => {
        if (completing) {
            return;
        }

        setCompleting(true);
        router.post(`/orders/${order.id}/complete`, {}, {
            onFinish: () => setCompleting(false),
        });
    }, [completing, order.id]);

    const run = useCallback(async () => {
        if (running) {
            return;
        }

        const statement = sql.trim();

        if (statement === '') {
            setError('Пустой запрос.');
            setResult(null);

            return;
        }

        setRunning(true);
        setError(null);
        setElapsed(null);
        const started = performance.now();

        try {
            const response = await fetch(`/orders/${order.id}/query`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-CSRF-TOKEN': csrfToken(),
                },
                credentials: 'same-origin',
                body: JSON.stringify({ sql: statement }),
            });

            const payload = (await response.json()) as QueryResult & { error?: string };

            if (!response.ok || payload.error) {
                setError(payload.error ?? 'Запрос не выполнен.');
                setResult(null);
            } else {
                setResult(payload);
                setError(null);
            }
        } catch (exception) {
            setError(exception instanceof Error ? exception.message : 'Сетевая ошибка.');
            setResult(null);
        } finally {
            setElapsed(Math.round(performance.now() - started));
            setRunning(false);
        }
    }, [order.id, running, sql]);

    const monacoOptions = useMemo(
        () => ({
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            lineNumbersMinChars: 3,
            scrollBeyondLastLine: false,
            automaticLayout: true,
            padding: { top: 14, bottom: 14 },
            renderLineHighlight: 'none' as const,
            overviewRulerLanes: 0,
            tabSize: 2,
            wordWrap: 'on' as const,
        }),
        [],
    );

    return (
        <GameLayout
            title={order.title}
            eyebrow="SQL-терминал"
            subtitle="Пишите запросы к своей схеме. Только SELECT, INSERT и UPDATE — остальное блокирует защита."
            actions={
                <div className="flex items-center gap-2">
                    <span className="rounded-lg border border-[#c9a961]/20 bg-[#c9a961]/[0.07] px-3 py-2 font-sans text-[12px] text-[#e0cb96]">
                        {sandbox}
                    </span>
                    {order.status === 'ready_for_queries' && (
                        <button
                            type="button"
                            onClick={completeOrder}
                            disabled={completing}
                            className="btn-primary px-3 py-2 text-xs"
                        >
                            {completing ? 'Сдаём…' : 'Сдать заказ'}
                        </button>
                    )}
                    <Link href="/orders" className="btn-ghost px-3 py-2 text-xs">
                        К списку заказов
                    </Link>
                </div>
            }
        >
            <Head title={`Терминал · ${order.title}`} />

            <div className="grid gap-5 lg:grid-cols-[minmax(260px,320px)_minmax(0,1fr)]">
                <div className="space-y-5">
                    <section className="panel p-5">
                        <p className="mono-label">Бриф клиента</p>
                        <p className="mt-3 text-xs leading-relaxed text-neutral-400">
                            {order.description}
                        </p>

                        <div className="mt-5 space-y-3">
                            {tables.map((table) => (
                                <div
                                    key={table.name}
                                    className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-2.5"
                                >
                                    <p className="font-sans text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[#e0cb96]/90">
                                        {table.name}
                                    </p>
                                    <ul className="mt-1.5 space-y-0.5">
                                        {table.columns.map((column) => (
                                            <li
                                                key={`${table.name}-${column.name}`}
                                                className="flex items-baseline justify-between gap-2 font-sans text-[12px] text-neutral-500"
                                            >
                                                <span className="truncate text-neutral-400">
                                                    {column.name}
                                                </span>
                                                <span className="shrink-0 text-[12px] text-neutral-600">
                                                    {column.type ?? 'column'}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    </section>

                    <section className="panel p-5">
                        <p className="mono-label">Готовые запросы</p>
                        <div className="mt-3 space-y-2">
                            {examples.map((example) => (
                                <button
                                    key={example.label}
                                    type="button"
                                    onClick={() => setSql(example.sql)}
                                    className="w-full rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-left transition hover:border-[#c9a961]/30 hover:bg-[#c9a961]/[0.06]"
                                >
                                    <span className="block text-[12.5px] font-medium text-slate-200">
                                        {example.label}
                                    </span>
                                    <span className="mt-0.5 block truncate font-sans text-[12px] text-neutral-500">
                                        {example.sql}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </section>
                </div>

                <div className="space-y-5">
                    <section className="panel overflow-hidden">
                        <div className="panel-header">
                            <span className="mono-label">Редактор</span>
                            <div className="flex items-center gap-2">
                                <span className="hidden font-sans text-[12px] uppercase tracking-[0.14em] text-neutral-600 sm:inline">
                                    Ctrl / ⌘ + Enter
                                </span>
                                <button
                                    type="button"
                                    onClick={run}
                                    disabled={running}
                                    className="btn-primary px-3.5 py-1.5 text-xs"
                                >
                                    {running ? 'Выполняется…' : 'Запустить query'}
                                </button>
                            </div>
                        </div>

                        <div className="border-b border-white/[0.06]">
                            <Editor
                                height="300px"
                                defaultLanguage="sql"
                                theme="vs-dark"
                                value={sql}
                                onChange={(value) => setSql(value ?? '')}
                                options={monacoOptions}
                                loading={
                                    <div className="flex h-[300px] items-center justify-center font-sans text-[12.5px] uppercase tracking-[0.14em] text-neutral-600">
                                        загружаем редактор…
                                    </div>
                                }
                                onMount={(editor, monaco) => {
                                    editor.addCommand(
                                        monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter,
                                        () => {
                                            void run();
                                        },
                                    );
                                }}
                            />
                        </div>

                        <div className="px-4 py-3 sm:px-5">
                            <div className="flex items-center justify-between gap-3">
                                <p className="mono-label">Результат</p>
                                <span className="font-sans text-[12px] uppercase tracking-[0.14em] text-neutral-600">
                                    {elapsed !== null ? `${elapsed} ms` : '—'}
                                </span>
                            </div>

                            <div className="mt-3">
                                {error && (
                                    <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-lg border border-[#b57d76]/30 bg-[#a26b64]/[0.08] px-3 py-2.5 font-sans text-[12.5px] leading-relaxed text-rose-200">
                                        {error}
                                    </pre>
                                )}

                                {!error && result?.kind === 'select' && (
                                    <div>
                                        <div className="mb-2 flex items-center justify-between gap-3">
                                            <p className="font-sans text-[12px] uppercase tracking-[0.14em] text-[#9caf8e]/80">
                                                {result.row_count ?? 0} row
                                                {(result.row_count ?? 0) === 1 ? '' : 's'}
                                            </p>
                                            <p className="font-sans text-[12px] text-neutral-600">
                                                {(result.columns ?? []).length} columns
                                            </p>
                                        </div>

                                        <div className="max-h-80 overflow-auto rounded-lg border border-white/[0.08] bg-ink-950/60">
                                            <table className="w-full border-collapse text-left">
                                                <thead className="sticky top-0 bg-ink-850">
                                                    <tr>
                                                        {(result.columns ?? []).map((column) => (
                                                            <th
                                                                key={column}
                                                                className="whitespace-nowrap border-b border-white/[0.08] px-3 py-2 font-sans text-[12px] uppercase tracking-[0.1em] text-[#e0cb96]/80"
                                                            >
                                                                {column}
                                                            </th>
                                                        ))}
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {(result.rows ?? []).map((row, rowIndex) => (
                                                        <tr
                                                            key={rowIndex}
                                                            className="odd:bg-white/[0.015]"
                                                        >
                                                            {(result.columns ?? []).map((column) => (
                                                                <td
                                                                    key={`${rowIndex}-${column}`}
                                                                    className="whitespace-nowrap border-b border-white/[0.04] px-3 py-1.5 font-sans text-[12px] text-neutral-300"
                                                                >
                                                                    {cellValue(row[column])}
                                                                </td>
                                                            ))}
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>

                                            {(result.rows ?? []).length === 0 && (
                                                <p className="px-3 py-6 text-center font-sans text-[12px] uppercase tracking-[0.14em] text-neutral-600">
                                                    пустой результат
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {!error && result?.kind === 'write' && (
                                    <div className="rounded-lg border border-emerald-400/25 bg-emerald-400/[0.07] px-3 py-2.5 font-sans text-[12.5px] text-[#b3c4a6]">
                                        {result.message}
                                    </div>
                                )}

                                {!error && !result && (
                                    <div className="rounded-lg border border-dashed border-white/[0.1] px-3 py-6 text-center font-sans text-[12px] uppercase tracking-[0.14em] text-neutral-600">
                                        выполните запрос, чтобы увидеть результат
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </GameLayout>
    );
}
