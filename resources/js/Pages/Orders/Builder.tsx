import { Head, Link, router, usePage } from '@inertiajs/react';
import type { FormDataConvertible } from '@inertiajs/core';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactFlow, {
    Background,
    BackgroundVariant,
    Controls,
    MarkerType,
    MiniMap,
    ReactFlowProvider,
    addEdge,
    useEdgesState,
    useNodesState,
    type Connection,
    type Edge,
    type Node,
    type ReactFlowInstance,
} from 'reactflow';
import 'reactflow/dist/style.css';
import TableNode from '../../Components/Er/TableNode';
import {
    NodeActionsProvider,
    type NodeActions,
} from '../../Components/Er/NodeActionsContext';
import type {
    Diagram,
    OrderPayload,
    PaletteItem,
    RelationType,
    SchemaColumn,
    TableNodeData,
    TrapBlock,
} from '../../types/builder';
import type { SharedProps } from '../../types';

const nodeTypes = { table: TableNode };

const HARDCORE_SECONDS = 5 * 60;

const ENTITY_TRAP_TYPES = ['normalization_slip', 'missing_constraint'];

function humanize(value: string): string {
    return value
        .replace(/[_-]+/g, ' ')
        .replace(/\b\w/g, (character) => character.toUpperCase());
}

function trapToPaletteItem(trap: TrapBlock): PaletteItem {
    const isEntity = ENTITY_TRAP_TYPES.includes(trap.type);

    if (isEntity) {
        return {
            kind: 'entity',
            key: `trap-entity:${trap.id}`,
            label: humanize(trap.id),
            hint: humanize(trap.type),
            columns: [
                {
                    name: humanize(trap.id).toLowerCase().replace(/\s+/g, '_'),
                    type: 'varchar(255)',
                },
            ],
        };
    }

    return {
        kind: 'attribute',
        key: `trap-attribute:${trap.id}`,
        label: humanize(trap.id),
        hint: humanize(trap.type),
        type: 'varchar(255)',
    };
}

/**
 * The palette deliberately mixes the client's real entities with the trap
 * blocks. Nothing in the UI marks which block is which — that is the game.
 */
function buildPalette(order: OrderPayload): { entities: PaletteItem[]; attributes: PaletteItem[] } {
    const tables = order.target_schema?.tables ?? [];
    const traps = order.trap_blocks ?? [];

    const entities: PaletteItem[] = [
        ...tables.map((table) => ({
            kind: 'entity' as const,
            key: `table:${table.name}`,
            label: table.name,
            hint: `колонок: ${table.columns.length}`,
            columns: table.columns.map((column) => ({
                name: column.name,
                type: column.type ?? 'varchar(255)',
            })),
        })),
        ...traps.map(trapToPaletteItem).filter((item) => item.kind === 'entity'),
    ];

    const seen = new Set<string>();
    const attributes: PaletteItem[] = [];

    tables.forEach((table) => {
        table.columns.forEach((column) => {
            if (seen.has(column.name)) {
                return;
            }
            seen.add(column.name);
            attributes.push({
                kind: 'attribute',
                key: `column:${column.name}`,
                label: column.name,
                hint: column.type ?? 'атрибут',
                type: column.type ?? 'varchar(255)',
            });
        });
    });

    traps
        .map(trapToPaletteItem)
        .filter((item) => item.kind === 'attribute')
        .forEach((item) => {
            if (!seen.has(item.label)) {
                seen.add(item.label);
                attributes.push(item);
            }
        });

    return { entities, attributes };
}

function initialNodes(order: OrderPayload): Node<TableNodeData>[] {
    return (order.user_schema?.nodes ?? []).map((node, index) => ({
        id: node.id,
        type: 'table',
        position: node.position ?? { x: 120 + index * 48, y: 120 + index * 48 },
        data: {
            table: node.table,
            columns: (node.columns ?? []).map((column) => ({
                name: column.name,
                type: column.type ?? 'varchar(255)',
            })),
        },
    }));
}

function initialEdges(order: OrderPayload): Edge[] {
    return (order.user_schema?.edges ?? []).map((edge, index) => ({
        id: edge.id ?? `edge-${index}`,
        source: edge.source,
        target: edge.target,
        type: 'smoothstep',
        label: edge.relation,
        data: { relation: edge.relation },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#22d3ee' },
        style: { stroke: '#22d3ee', strokeWidth: 1.6 },
        labelStyle: {
            fill: '#a5f3fc',
            fontFamily: 'JetBrains Mono, ui-monospace, monospace',
            fontSize: 12,
            fontWeight: 600,
        },
        labelBgStyle: { fill: '#07121e', stroke: '#22d3ee55' },
        labelBgPadding: [6, 3],
        labelBgBorderRadius: 4,
    }));
}

type ValidConnection = {
    source: string;
    target: string;
    sourceHandle?: string | null;
    targetHandle?: string | null;
};

function relationEdge(connection: ValidConnection, relation: RelationType, id: string): Edge {
    return {
        ...connection,
        id,
        type: 'smoothstep',
        label: relation,
        data: { relation },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#22d3ee' },
        style: { stroke: '#22d3ee', strokeWidth: 1.6 },
        labelStyle: {
            fill: '#a5f3fc',
            fontFamily: 'JetBrains Mono, ui-monospace, monospace',
            fontSize: 10,
            fontWeight: 600,
        },
        labelBgStyle: { fill: '#07121e', stroke: '#22d3ee55' },
        labelBgPadding: [6, 3],
        labelBgBorderRadius: 4,
    };
}

function BuilderCanvas({ order }: { order: OrderPayload }) {
    const [nodes, setNodes, onNodesChange] = useNodesState<TableNodeData>(initialNodes(order));
    const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges(order));
    const [instance, setInstance] = useState<ReactFlowInstance | null>(null);
    const historyRef = useRef<Array<{ nodes: Node<TableNodeData>[]; edges: Edge[] }>>([]);
    const historyIndexRef = useRef(-1);
    const suppressHistoryRef = useRef(false);
    const [canUndo, setCanUndo] = useState(false);
    const [canRedo, setCanRedo] = useState(false);
    const [pending, setPending] = useState<Connection | null>(null);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z') return;

            event.preventDefault();
            restoreHistory(historyIndexRef.current + (event.shiftKey ? 1 : -1));
        };

        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, []);

    useEffect(() => {
        if (suppressHistoryRef.current) {
            suppressHistoryRef.current = false;

            return;
        }

        const timer = window.setTimeout(() => {
            const snapshot = { nodes, edges } as { nodes: Node<TableNodeData>[]; edges: Edge[] };
            const current = historyRef.current[historyIndexRef.current];

            if (current !== undefined && JSON.stringify(current) === JSON.stringify(snapshot)) {
                return;
            }

            historyRef.current = historyRef.current.slice(0, historyIndexRef.current + 1);
            historyRef.current.push(snapshot);

            if (historyRef.current.length > 40) historyRef.current.shift();

            historyIndexRef.current = historyRef.current.length - 1;
            setCanUndo(historyIndexRef.current > 0);
            setCanRedo(false);
        }, 350);

        return () => window.clearTimeout(timer);
    }, [nodes, edges]);

    const restoreHistory = (index: number) => {
        const snapshot = historyRef.current[index];

        if (snapshot === undefined) return;

        suppressHistoryRef.current = true;
        historyIndexRef.current = index;
        setNodes(snapshot.nodes);
        setEdges(snapshot.edges);
        setCanUndo(index > 0);
        setCanRedo(index < historyRef.current.length - 1);
    };

    const connectedIds = useMemo(
        () => new Set(edges.flatMap((edge) => [edge.source, edge.target])),
        [edges],
    );

    const flowNodes = useMemo(
        () =>
            nodes.map((node) => ({
                ...node,
                data: {
                    ...node.data,
                    unconnected: edges.length > 0 && !connectedIds.has(node.id),
                },
            })),
        [nodes, edges, connectedIds],
    );

    const autoLayout = () => {
        setNodes((current) =>
            current.map((node, index) => ({
                ...node,
                position: { x: 80 + (index % 3) * 300, y: 80 + Math.floor(index / 3) * 270 },
            })),
        );

        window.setTimeout(() => instance?.fitView({ padding: 0.2, duration: 300 }), 80);
    };
    const [hardcore, setHardcore] = useState<boolean>(Boolean(order.user_schema?.hardcore));
    const [secondsLeft, setSecondsLeft] = useState(HARDCORE_SECONDS);
    const [saving, setSaving] = useState(false);

    const sequence = useRef(1);

    const page = usePage<SharedProps>();
    const schemaError = page.props.errors?.schema;

    const palette = useMemo(() => buildPalette(order), [order]);

    const selectedNodeId = nodes.find((node) => node.selected)?.id ?? null;

    useEffect(() => {
        if (!hardcore) {
            setSecondsLeft(HARDCORE_SECONDS);

            return;
        }

        setSecondsLeft((current) => (current === HARDCORE_SECONDS ? current : HARDCORE_SECONDS));
        const timer = window.setInterval(() => {
            setSecondsLeft((current) => (current > 0 ? current - 1 : 0));
        }, 1000);

        return () => window.clearInterval(timer);
    }, [hardcore]);

    const timeExpired = hardcore && secondsLeft === 0;

    const nextId = useCallback(() => {
        sequence.current += 1;

        return `table-${Date.now().toString(36)}-${sequence.current}`;
    }, []);

    const addTable = useCallback(
        (label: string, columns: SchemaColumn[] = [], position?: { x: number; y: number }) => {
            const id = nextId();
            setNodes((current) => [
                ...current,
                {
                    id,
                    type: 'table',
                    position:
                        position ?? {
                            x: 80 + (current.length % 3) * 300,
                            y: 90 + Math.floor(current.length / 3) * 300,
                        },
                    data: {
                        table: label.toLowerCase().replace(/\s+/g, '_'),
                        columns,
                    },
                },
            ]);

            return id;
        },
        [nextId, setNodes],
    );

    const appendColumn = useCallback(
        (nodeId: string, column: SchemaColumn) => {
            setNodes((current) =>
                current.map((node) =>
                    node.id === nodeId
                        ? {
                              ...node,
                              data: {
                                  ...node.data,
                                  columns: [...node.data.columns, column],
                              },
                          }
                        : node,
                ),
            );
        },
        [setNodes],
    );

    const renameTable = useCallback(
        (id: string, table: string) =>
            setNodes((current) =>
                current.map((node) =>
                    node.id === id ? { ...node, data: { ...node.data, table } } : node,
                ),
            ),
        [setNodes],
    );

    const addColumnTo = useCallback(
        (id: string) =>
            setNodes((current) =>
                current.map((node) =>
                    node.id === id
                        ? {
                              ...node,
                              data: {
                                  ...node.data,
                                  columns: [
                                      ...node.data.columns,
                                      {
                                          name: `column_${node.data.columns.length + 1}`,
                                          type: 'varchar(255)',
                                      },
                                  ],
                              },
                          }
                        : node,
                ),
            ),
        [setNodes],
    );

    const updateNodeColumn = useCallback(
        (id: string, index: number, next: Partial<SchemaColumn>) =>
            setNodes((current) =>
                current.map((node) =>
                    node.id === id
                        ? {
                              ...node,
                              data: {
                                  ...node.data,
                                  columns: node.data.columns.map((column, position) =>
                                      position === index ? { ...column, ...next } : column,
                                  ),
                              },
                          }
                        : node,
                ),
            ),
        [setNodes],
    );

    const removeNodeColumn = useCallback(
        (id: string, index: number) =>
            setNodes((current) =>
                current.map((node) =>
                    node.id === id
                        ? {
                              ...node,
                              data: {
                                  ...node.data,
                                  columns: node.data.columns.filter(
                                      (_, position) => position !== index,
                                  ),
                              },
                          }
                        : node,
                ),
            ),
        [setNodes],
    );

    const removeTable = useCallback(
        (id: string) => {
            setNodes((current) => current.filter((node) => node.id !== id));
            setEdges((current) =>
                current.filter((edge) => edge.source !== id && edge.target !== id),
            );
        },
        [setEdges, setNodes],
    );

    const nodeActions = useMemo<NodeActions>(
        () => ({
            renameTable,
            addColumn: addColumnTo,
            updateColumn: updateNodeColumn,
            removeColumn: removeNodeColumn,
            removeTable,
        }),
        [addColumnTo, removeNodeColumn, removeTable, renameTable, updateNodeColumn],
    );

    const pointToFlow = useCallback(
        (clientX: number, clientY: number) => {
            if (!instance) {
                return { x: 0, y: 0 };
            }

            const flow = instance as unknown as {
                screenToFlowPosition?: (point: { x: number; y: number }) => { x: number; y: number };
                project?: (point: { x: number; y: number }) => { x: number; y: number };
            };

            if (typeof flow.screenToFlowPosition === 'function') {
                return flow.screenToFlowPosition({ x: clientX, y: clientY });
            }

            if (typeof flow.project === 'function') {
                return flow.project({ x: clientX, y: clientY });
            }

            return { x: 0, y: 0 };
        },
        [instance],
    );

    const handlePaletteClick = useCallback(
        (item: PaletteItem) => {
            if (item.kind === 'entity') {
                addTable(item.label, item.columns);

                return;
            }

            const column: SchemaColumn = { name: item.label, type: item.type };

            if (selectedNodeId) {
                appendColumn(selectedNodeId, column);

                return;
            }

            addTable('new_table', [column]);
        },
        [addTable, appendColumn, selectedNodeId],
    );

    const handleDrop = useCallback(
        (event: React.DragEvent<HTMLDivElement>) => {
            event.preventDefault();
            const raw = event.dataTransfer.getData('application/reactflow');

            if (!raw) {
                return;
            }

            let item: PaletteItem;

            try {
                item = JSON.parse(raw) as PaletteItem;
            } catch {
                return;
            }

            const position = pointToFlow(event.clientX, event.clientY);
            const dropTarget = (event.target as HTMLElement).closest('.react-flow__node');
            const targetId = dropTarget?.getAttribute('data-id') ?? null;

            if (item.kind === 'entity') {
                addTable(item.label, item.columns, { x: position.x - 124, y: position.y - 24 });

                return;
            }

            const column: SchemaColumn = { name: item.label, type: item.type };

            if (targetId) {
                appendColumn(targetId, column);

                return;
            }

            addTable('new_table', [column], { x: position.x - 124, y: position.y - 24 });
        },
        [addTable, appendColumn, pointToFlow],
    );

    const onConnect = useCallback((connection: Connection) => {
        setPending(connection);
    }, []);

    // Esc закрывает выбор типа связи.
    useEffect(() => {
        if (pending === null) return;

        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setPending(null);
            }
        };

        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, [pending]);

    const confirmRelation = useCallback(
        (relation: RelationType) => {
            if (!pending?.source || !pending?.target) {
                return;
            }

            const connection: ValidConnection = {
                source: pending.source,
                target: pending.target,
                sourceHandle: pending.sourceHandle,
                targetHandle: pending.targetHandle,
            };

            setEdges((current) =>
                addEdge(relationEdge(connection, relation, `edge-${Date.now().toString(36)}`), current),
            );
            setPending(null);
        },
        [pending, setEdges],
    );

    const saveSchema = useCallback(() => {
        const schema: Diagram = {
            nodes: nodes.map((node) => ({
                id: node.id,
                table: node.data.table,
                columns: node.data.columns,
                position: {
                    x: Math.round(node.position.x),
                    y: Math.round(node.position.y),
                },
            })),
            edges: edges.map((edge) => ({
                id: edge.id,
                source: edge.source,
                target: edge.target,
                relation: (edge.data?.relation ?? '1:N') as RelationType,
            })),
            hardcore,
        };

        router.post(
            `/orders/${order.id}/save`,
            { schema: schema as unknown as FormDataConvertible },
            {
                preserveScroll: true,
                onStart: () => setSaving(true),
                onFinish: () => setSaving(false),
            },
        );
    }, [edges, hardcore, nodes, order.id]);

    const minutes = Math.floor(secondsLeft / 60);
    const seconds = secondsLeft % 60;
    const clock = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

    return (
        <div className="flex h-screen flex-col overflow-hidden bg-ink-950 text-slate-200">
            <Head title={`Схема · ${order.title}`} />

            <header className="z-20 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-ink-950/90 px-4 py-3 backdrop-blur-xl sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                    <Link
                        href="/orders"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-neutral-400 transition hover:border-white/20 hover:text-white"
                        aria-label="К списку заказов"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-4 w-4"
                            aria-hidden="true"
                        >
                            <path d="M15 6l-6 6 6 6" />
                        </svg>
                    </Link>

                    <div className="min-w-0">
                        <p className="mono-label text-[#c9a961]/70">ER-конструктор</p>
                        <h1 className="truncate text-sm font-semibold text-white">{order.title}</h1>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    <span className="hidden rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-1 font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-400 sm:inline-flex">
                        {order.difficulty === 'hard' ? 'СЛОЖНО' : 'ЛЕГКО'}
                    </span>

                    <button
                        type="button"
                        onClick={() => setHardcore((value) => !value)}
                        aria-pressed={hardcore}
                        className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 font-sans text-[12px] uppercase tracking-[0.14em] transition ${
                            hardcore
                                ? 'border-[#c98f87]/40 bg-[#b57d76]/[0.12] text-rose-200'
                                : 'border-white/10 bg-white/[0.03] text-neutral-400 hover:border-white/20 hover:text-slate-200'
                        }`}
                    >
                        <span
                            className={`relative flex h-3.5 w-6 items-center rounded-full transition ${
                                hardcore ? 'bg-[#b57d76]/70' : 'bg-white/15'
                            }`}
                        >
                            <span
                                className={`absolute h-2.5 w-2.5 rounded-full bg-white transition-all ${
                                    hardcore ? 'left-3' : 'left-0.5'
                                }`}
                            />
                        </span>
                        Хардкор
                    </button>

                    {hardcore && (
                        <span
                            className={`rounded-xl border px-3 py-2 font-sans text-xs tabular-nums ${
                                timeExpired
                                    ? 'animate-pulse border-[#b57d76]/50 bg-[#a26b64]/15 text-rose-200'
                                    : 'border-[#c9a961]/30 bg-[#c9a961]/[0.08] text-[#e0cb96]'
                            }`}
                            aria-live="polite"
                        >
                            {timeExpired ? 'TIME UP' : clock}
                        </span>
                    )}

                    {order.sandbox_schema && (
                        <Link
                            href={`/orders/${order.id}/terminal`}
                            className="btn-ghost px-3 py-2 text-xs"
                        >
                            Терминал
                        </Link>
                    )}

                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={() => restoreHistory(historyIndexRef.current - 1)}
                            disabled={!canUndo}
                            className="btn-ghost px-2.5 py-2 text-xs disabled:opacity-40"
                            title="Отменить (Ctrl+Z)"
                        >
                            ↶
                        </button>
                        <button
                            type="button"
                            onClick={() => restoreHistory(historyIndexRef.current + 1)}
                            disabled={!canRedo}
                            className="btn-ghost px-2.5 py-2 text-xs disabled:opacity-40"
                            title="Повторить (Ctrl+Shift+Z)"
                        >
                            ↷
                        </button>
                        <button
                            type="button"
                            onClick={autoLayout}
                            disabled={nodes.length === 0}
                            className="btn-ghost px-2.5 py-2 text-xs disabled:opacity-40"
                            title="Авто-раскладка таблиц"
                        >
                            Раскладка
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={saveSchema}
                        disabled={saving || nodes.length === 0 || timeExpired}
                        className="btn-primary px-4 py-2 text-xs"
                    >
                        {saving ? 'Сохраняем…' : 'Сохранить схему'}
                    </button>
                </div>
            </header>

            {schemaError && (
                <div className="shrink-0 border-b border-[#b57d76]/30 bg-[#a26b64]/10 px-4 py-2.5 text-xs text-rose-100 sm:px-6">
                    <p className="font-sans text-[12px] uppercase tracking-[0.14em] text-[#c98f87]">
                        Схема не принята
                    </p>
                    <p className="mt-1 leading-relaxed">{schemaError}</p>
                </div>
            )}

            <div className="flex min-h-0 flex-1">
                <aside className="hidden w-[264px] shrink-0 flex-col overflow-y-auto border-r border-white/[0.08] bg-ink-900/60 p-4 sm:flex">
                    <p className="mono-label">Бриф клиента</p>
                    <p className="mt-2 text-[12.5px] leading-relaxed text-neutral-500">
                        {order.description}
                    </p>

                    <div className="mt-5">
                        <p className="mono-label">Сущности</p>
                        <div className="mt-2 space-y-1.5">
                            {palette.entities.map((item) => (
                                <button
                                    key={item.key}
                                    type="button"
                                    draggable
                                    onDragStart={(event) => {
                                        event.dataTransfer.setData(
                                            'application/reactflow',
                                            JSON.stringify(item),
                                        );
                                        event.dataTransfer.effectAllowed = 'move';
                                    }}
                                    onClick={() => handlePaletteClick(item)}
                                    className="flex w-full items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-2 text-left transition hover:border-[#c9a961]/30 hover:bg-[#c9a961]/[0.06] active:translate-y-px"
                                >
                                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#c9a961]/25 bg-[#c9a961]/10 text-[#e0cb96]">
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
                                            <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
                                            <path d="M3.5 9.5h17M9 9.5v10" />
                                        </svg>
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-[13px] font-medium text-slate-200">
                                            {item.label}
                                        </span>
                                        <span className="block truncate font-sans text-[12px] uppercase tracking-[0.1em] text-neutral-600">
                                            {item.hint}
                                        </span>
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="mt-6">
                        <p className="mono-label">Атрибуты</p>
                        <div className="mt-2 space-y-1.5">
                            {palette.attributes.map((item) => (
                                <button
                                    key={item.key}
                                    type="button"
                                    draggable
                                    onDragStart={(event) => {
                                        event.dataTransfer.setData(
                                            'application/reactflow',
                                            JSON.stringify(item),
                                        );
                                        event.dataTransfer.effectAllowed = 'move';
                                    }}
                                    onClick={() => handlePaletteClick(item)}
                                    className="flex w-full items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-left transition hover:border-[#c9a961]/30 hover:bg-[#c9a961]/[0.06] active:translate-y-px"
                                >
                                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#c9a961]/60" />
                                    <span className="min-w-0 flex-1 truncate font-sans text-[12.5px] text-neutral-300">
                                        {item.label}
                                    </span>
                                    <span className="shrink-0 font-sans text-[12px] text-neutral-600">
                                        {'type' in item ? item.type : ''}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <p className="mt-6 border-t border-white/[0.06] pt-3 text-[12px] leading-relaxed text-neutral-600">
                        Все блоки взяты из брифа клиента. Ни один не помечен как
                        верный или опасный.
                    </p>
                </aside>

                <div
                    className="relative min-h-0 min-w-0 flex-1"
                    onDrop={handleDrop}
                    onDragOver={(event) => {
                        event.preventDefault();
                        event.dataTransfer.dropEffect = 'move';
                    }}
                >
                    <div
                        className="absolute left-0 right-0 top-0 z-10 flex gap-2 overflow-x-auto border-b border-white/[0.08] bg-ink-950/95 px-3 py-2 sm:hidden"
                        data-testid="mobile-palette"
                    >
                        <span className="shrink-0 self-center font-sans text-[12px] uppercase tracking-[0.12em] text-neutral-500">
                            таблицы
                        </span>
                        {palette.entities.map((item) => (
                            <button
                                key={item.key}
                                type="button"
                                onClick={() => handlePaletteClick(item)}
                                className="min-h-[36px] shrink-0 rounded-lg border border-white/[0.1] bg-white/[0.03] px-3 py-2 font-sans text-[12.5px] text-neutral-300 active:translate-y-px"
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>
                    <NodeActionsProvider value={nodeActions}>
                        <ReactFlow
                            nodes={flowNodes}
                            edges={edges}
                            onNodesChange={onNodesChange}
                            onEdgesChange={onEdgesChange}
                            onConnect={onConnect}
                            onInit={setInstance}
                            nodeTypes={nodeTypes}
                            fitView
                            fitViewOptions={{ padding: 0.2, minZoom: 0.85 }}
                            minZoom={0.25}
                            maxZoom={1.75}
                            deleteKeyCode={['Backspace', 'Удалить']}
                            className="bg-transparent"
                        >
                            <Background
                                variant={BackgroundVariant.Dots}
                                gap={22}
                                size={1}
                                color="rgba(148,163,184,0.18)"
                            />
                            <Controls showInteractive={false} />
                            <MiniMap
                                pannable
                                zoomable
                                className="!bottom-4 !right-4 !h-24 !w-36 overflow-hidden !rounded-lg !border !border-white/10 !bg-ink-900/90"
                                maskColor="rgba(4,10,18,0.75)"
                                nodeColor="#164e63"
                                nodeStrokeColor="#22d3ee"
                            />
                        </ReactFlow>
                    </NodeActionsProvider>

                    {nodes.length === 0 && (
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                            <div className="rounded-2xl border border-dashed border-white/[0.12] bg-ink-950/60 px-6 py-5 text-center backdrop-blur-sm">
                                <p className="text-sm font-medium text-neutral-300">
                                    Перетащите сущность на холст
                                </p>
                                <p className="mt-1 font-sans text-[12px] uppercase tracking-[0.14em] text-neutral-600">
                                    затем свяжите таблицы
                                </p>
                            </div>
                        </div>
                    )}

                    <div className="pointer-events-none absolute left-4 top-4 rounded-lg border border-white/[0.08] bg-ink-950/80 px-3 py-1.5 font-sans text-[12px] uppercase tracking-[0.14em] text-neutral-500 backdrop-blur">
                        {nodes.length} таблиц · {edges.length} связей
                    </div>
                </div>
            </div>

            {pending && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/80 px-4 backdrop-blur-sm">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Выберите тип связи"
                        className="panel w-full max-w-sm p-6"
                    >
                        <p className="mono-label">Связь</p>
                        <h2 className="mt-2 text-lg font-semibold text-white">
                            Выберите кардинальность
                        </h2>
                        <p className="mt-1 text-xs leading-relaxed text-neutral-500">
                            Как связаны эти две таблицы?
                        </p>

                        <div className="mt-5 space-y-2">
                            {(
                                [
                                    ['1:1', 'One row matches exactly one row.'],
                                    ['1:N', 'One row owns many rows.'],
                                    ['M:N', 'Many rows on both sides.'],
                                ] as Array<[RelationType, string]>
                            ).map(([relation, copy]) => (
                                <button
                                    key={relation}
                                    type="button"
                                    onClick={() => confirmRelation(relation)}
                                    className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-left transition hover:border-[#c9a961]/40 hover:bg-[#c9a961]/[0.07]"
                                >
                                    <span className="flex h-8 w-11 shrink-0 items-center justify-center rounded-lg border border-[#c9a961]/25 bg-[#c9a961]/10 font-sans text-[12.5px] font-semibold text-[#e0cb96]">
                                        {relation}
                                    </span>
                                    <span className="text-[12.5px] leading-relaxed text-neutral-400">
                                        {copy}
                                    </span>
                                </button>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={() => setPending(null)}
                            className="btn-ghost mt-4 w-full py-2 text-xs"
                        >
                            Отмена
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default function Builder({ order }: { order: OrderPayload }) {
    return (
        <ReactFlowProvider>
            <BuilderCanvas order={order} />
        </ReactFlowProvider>
    );
}
