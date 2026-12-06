import { memo } from 'react';
import { Handle, Position, type NodeProps } from 'reactflow';
import type { TableNodeData } from '../../types/builder';
import { useNodeActions } from './NodeActionsContext';

const COLUMN_TYPES = [
    'bigint',
    'int',
    'varchar(255)',
    'varchar(64)',
    'text',
    'timestamp',
    'decimal(10,2)',
    'boolean',
];

function TableNode({ id, data, selected }: NodeProps<TableNodeData>) {
    const { renameTable, addColumn, updateColumn, removeColumn, removeTable } = useNodeActions();

    return (
        <div
            className={`w-[248px] overflow-hidden rounded-xl border bg-ink-900/95 shadow-panel backdrop-blur transition ${
                data.invalid
                    ? 'border-[#b57d76] ring-2 ring-[#b57d76]/70'
                    : data.unconnected
                      ? 'border-dashed border-[#c9a961]/50'
                      : selected
                        ? 'border-[#c9a961]/60 shadow-[0_0_0_1px_rgba(201,169,97,0.35),0_22px_60px_-30px_rgba(201,169,97,0.55)]'

                      : 'border-white/[0.09]'
            }`}
        >
            <Handle
                type="target"
                id="table-target"
                position={Position.Left}
                className="!h-7 !w-7 !border-2 !border-ink-950 !bg-[#c9a961]"

            />
            <Handle
                type="source"
                id="table-source"
                position={Position.Right}
                className="!h-7 !w-7 !border-2 !border-ink-950 !bg-[#c9a961]"

            />

            <div className="flex items-center gap-2 border-b border-white/[0.07] bg-white/[0.03] px-2.5 py-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#c9a961]/25 bg-[#c9a961]/10 font-sans text-[12px] text-[#e0cb96]">
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-3 w-3"
                        aria-hidden="true"
                    >
                        <ellipse cx="12" cy="5.5" rx="7" ry="3" />
                        <path d="M5 5.5v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
                        <path d="M5 11.5v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
                    </svg>
                </span>

                <input
                    value={data.table}
                    onChange={(event) => renameTable(id, event.target.value)}
                    spellCheck={false}
                    aria-label="Имя таблицы"
                    className="nodrag min-w-0 flex-1 rounded bg-transparent px-1 py-1 font-sans text-[12.5px] font-semibold uppercase tracking-[0.09em] text-white outline-none focus:bg-white/[0.06]"
                />

                <button
                    type="button"
                    onClick={() => removeTable(id)}
                    title="Удалить таблицу"
                    aria-label="Удалить таблицу"
                    className="nodrag flex h-8 w-8 shrink-0 items-center justify-center rounded text-neutral-500 transition hover:bg-[#b57d76]/10 hover:text-[#c98f87]"
                >
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        className="h-3 w-3"
                        aria-hidden="true"
                    >
                        <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                </button>
            </div>

            <div className="divide-y divide-white/[0.05]">
                {data.columns.length === 0 && (
                    <p className="px-3 py-3 font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-600">
                        нет колонок
                    </p>
                )}

                {data.columns.map((column, index) => (
                    <div
                        key={`${column.name}-${index}`}
                        className={`group relative flex items-center gap-1.5 px-2 py-1.5 ${
                            data.invalidColumns?.includes(column.name)
                                ? 'bg-[#b57d76]/15 shadow-[inset_2px_0_0_#b57d76]'
                                : ''
                        }`}
                    >
                        <span className="h-1 w-1 shrink-0 rounded-full bg-[#c9a961]/60" />
                        <Handle
                            type="source"
                            id={`column:${index}`}
                            position={Position.Right}
                            className="!h-3 !w-3 !border !border-ink-950 !bg-[#c9a961]"
                            style={{ top: '50%', right: 2 }}
                        />

                        <input
                            value={column.name}
                            onChange={(event) => updateColumn(id, index, { name: event.target.value })}
                            spellCheck={false}
                            aria-label={`Column ${index + 1} name`}
                            className="nodrag min-h-[30px] min-w-0 flex-1 rounded bg-transparent px-1 py-1 font-sans text-[12.5px] text-slate-200 outline-none focus:bg-white/[0.06]"
                        />
                        <select
                            value={column.type}
                            onChange={(event) => updateColumn(id, index, { type: event.target.value })}
                            aria-label={`Column ${index + 1} type`}
                            className="nodrag min-h-[30px] shrink-0 rounded border border-white/[0.08] bg-ink-950/80 px-1.5 py-1 font-sans text-[12px] text-[#e0cb96]/80 outline-none focus:border-[#c9a961]/40"
                        >
                            {COLUMN_TYPES.map((type) => (
                                <option key={type} value={type}>
                                    {type}
                                </option>
                            ))}
                        </select>
                        <button
                            type="button"
                            onClick={() => removeColumn(id, index)}
                            title="Удалить колонку"
                            aria-label={`Удалить колонку ${column.name}`}
                            className="nodrag flex h-8 w-8 shrink-0 items-center justify-center rounded text-neutral-600 opacity-100 transition hover:text-[#c98f87] sm:opacity-0 sm:group-hover:opacity-100"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                className="h-2.5 w-2.5"
                                aria-hidden="true"
                            >
                                <path d="M6 6l12 12M18 6L6 18" />
                            </svg>
                        </button>
                    </div>
                ))}
            </div>

            <button
                type="button"
                onClick={() => addColumn(id)}
                className="nodrag flex min-h-[34px] w-full items-center justify-center gap-1.5 border-t border-white/[0.06] py-2 font-sans text-[12px] uppercase tracking-[0.14em] text-neutral-500 transition hover:bg-[#c9a961]/[0.06] hover:text-[#e0cb96]"
            >
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    className="h-2.5 w-2.5"
                    aria-hidden="true"
                >
                    <path d="M12 5v14M5 12h14" />
                </svg>
                добавить колонку
            </button>
        </div>
    );
}

export default memo(TableNode);
