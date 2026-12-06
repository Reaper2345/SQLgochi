import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';

export interface CatalogColumn<T> {
    key: string;
    label: string;
    render?: (row: T) => ReactNode;
    className?: string;
}

interface CatalogTableProps<T> {
    columns: CatalogColumn<T>[];
    rows: T[];
    rowKey: (row: T) => string | number;
    onEdit?: (row: T) => void;
    onDelete?: (row: T) => void;
    empty?: string;
}

export default function CatalogTable<T>({
    columns,
    rows,
    rowKey,
    onEdit,
    onDelete,
    empty = 'Записей нет.',
}: CatalogTableProps<T>) {
    const [query, setQuery] = useState('');

    const filtered = useMemo(() => {
        const needle = query.trim().toLowerCase();
        if (!needle) return rows;

        return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(needle));
    }, [query, rows]);

    const actions = Boolean(onEdit || onDelete);

    return (
        <div className="panel overflow-hidden">
            <div className="border-b border-barber-line p-3">
                <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Фильтр…"
                    className="field-input h-9 w-full max-w-xs text-xs"
                    data-testid="catalog-filter"
                />
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                    <thead className="bg-white/[0.02] text-[12px] uppercase tracking-[0.12em] text-neutral-500">
                        <tr>
                            {columns.map((column) => (
                                <th key={column.key} scope="col" className="px-3 py-2 font-medium">
                                    {column.label}
                                </th>
                            ))}
                            {actions && <th scope="col" className="px-3 py-2 text-right font-medium">Действия</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map((row) => (
                            <tr key={rowKey(row)} className="border-t border-barber-line/60">
                                {columns.map((column) => (
                                    <td key={column.key} className={`px-3 py-2 text-barber-text ${column.className ?? ''}`}>
                                        {column.render ? column.render(row) : String((row as Record<string, unknown>)[column.key] ?? '—')}
                                    </td>
                                ))}
                                {actions && (
                                    <td className="px-3 py-2 text-right whitespace-nowrap">
                                        {onEdit && (
                                            <button
                                                type="button"
                                                onClick={() => onEdit(row)}
                                                className="inline-flex min-h-[32px] items-center rounded px-1.5 py-1 text-[12.5px] text-signal hover:underline"
                                            >
                                                Изменить
                                            </button>
                                        )}
                                        {onDelete && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (window.confirm('Удалить запись?')) onDelete(row);
                                                }}
                                                className="ml-2 inline-flex min-h-[32px] items-center rounded px-1.5 py-1 text-[12.5px] text-[#c98f87] hover:underline"
                                            >
                                                Удалить
                                            </button>
                                        )}
                                    </td>
                                )}
                            </tr>
                        ))}
                        {filtered.length === 0 && (
                            <tr>
                                <td colSpan={columns.length + (actions ? 1 : 0)} className="px-3 py-6 text-center text-neutral-500">
                                    {empty}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
