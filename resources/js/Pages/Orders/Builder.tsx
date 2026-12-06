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
import { layoutTables } from '../../lib/erLayout';
import {
    mapValidationIssues,
    validateRelationDraft,
    type RelationDraft,
    type ValidationIssue,
} from '../../lib/erValidation';

const nodeTypes = { table: TableNode };

const HARDCORE_SECONDS = 5 * 60;

const GOLD = '#c9a961';
const MUTED_GOLD = '#7c7261';
const VALIDATION_RED = '#b57d76';

interface DraftRelation extends RelationDraft {
    sourceLabel: string;
    targetLabel: string;
    x: number;
    y: number;
}

type RelationEdgeData = {
    relation: RelationType;
    source_column?: string | null;
    target_column?: string | null;
    invalid?: boolean;
};

const ENTITY_TRAP_TYPES = ['normalization_slip', 'missing_constraint'];

function humanize(value: string): string {
    return value
        .replace(/[_-]+/g, ' ')
        .replace(/\b\w/g, (character) => character.toUpperCase());
}

function csrfToken(): string {
    const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/);

    return match ? decodeURIComponent(match[1]) : '';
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


function relationEdge(
    source: string,
    target: string,
    sourceColumn: string | null,
    targetColumn: string | null,
    relation: RelationType,
    id: string,
): Edge<RelationEdgeData> {
    const accent = sourceColumn && targetColumn ? GOLD : MUTED_GOLD;

    return {
        id,
        source,
        target,
        type: 'smoothstep',
        label: relation,
        data: {
            relation,
            source_column: sourceColumn,
            target_column: targetColumn,
        },
        markerEnd: { type: MarkerType.ArrowClosed, color: accent },
        style: { stroke: accent, strokeWidth: 1.8 },
        labelStyle: {
            fill: sourceColumn && targetColumn ? '#e8d7a8' : '#b8ad97',
            fontFamily: 'JetBrains Mono, ui-monospace, monospace',
            fontSize: 10,
            fontWeight: 600,
        },
        labelBgStyle: { fill: '#07121e', stroke: `${accent}66` },
        labelBgPadding: [6, 3],
        labelBgBorderRadius: 4,
    };
}

function initialEdges(order: OrderPayload): Edge<RelationEdgeData>[] {
    return (order.user_schema?.edges ?? []).map((edge, index) =>
        relationEdge(
            edge.source,
            edge.target,
            edge.source_column ?? null,
            edge.target_column ?? null,
            edge.relation,
            edge.id ?? `edge-${index}`,
        ),
    );
}

function BuilderCanvas({ order }: { order: OrderPayload }) {
    const [nodes, setNodes, onNodesChange] = useNodesState<TableNodeData>(initialNodes(order));
    const [edges, setEdges, onEdgesChange] = useEdgesState<RelationEdgeData>(initialEdges(order));
    const [instance, setInstance] = useState<ReactFlowInstance | null>(null);

    const [pending, setPending] = useState<DraftRelation | null>(null);

    const historyRef = useRef<Array<{ nodes: Node<TableNodeData>[]; edges: Edge<RelationEdgeData>[] }>>([]);
    const historyIndexRef = useRef(-1);
    const suppressHistoryRef = useRef(false);
    const [canUndo, setCanUndo] = useState(false);
    const [canRedo, setCanRedo] = useState(false);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z') return;
            const target = event.target as HTMLElement | null;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
            event.preventDefault();
            restoreHistory(historyIndexRef.current + (event.shiftKey ? 1 : -1));
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    useEffect(() => {
        if (suppressHistoryRef.current) { suppressHistoryRef.current = false; return; }
        const timer = window.setTimeout(() => {
            const snapshot = { nodes, edges } as { nodes: Node<TableNodeData>[]; edges: Edge<RelationEdgeData>[] };
            const current = historyRef.current[historyIndexRef.current];
            if (current !== undefined && JSON.stringify(current) === JSON.stringify(snapshot)) return;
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
    const [hardcore, setHardcore] = useState<boolean>(Boolean(order.user_schema?.hardcore));
    const [secondsLeft, setSecondsLeft] = useState(HARDCORE_SECONDS);
    const [saving, setSaving] = useState(false);
    const [toast, setToast] = useState<string | null>(null);
    const [issues, setIssues] = useState<ValidationIssue[]>([]);
    const [validationState, setValidationState] = useState<
        'idle' | 'checking' | 'valid' | 'invalid'
    >('idle');
    const [panelOpen, setPanelOpen] = useState(true);

    const sequence = useRef(1);
    const toastTimer = useRef<number | null>(null);
    const layoutTimer = useRef<number | null>(null);
    const validationAbort = useRef<AbortController | null>(null);
    const canvasRef = useRef<HTMLDivElement | null>(null);

    const page = usePage<SharedProps>();
    const schemaError = page.props.errors?.schema;

    const palette = useMemo(() => buildPalette(order), [order]);

    const selectedNodeId = nodes.find((node) => node.selected)?.id ?? null;

    const showToast = useCallback((message: string) => {
        setToast(message);

        if (toastTimer.current !== null) {
            window.clearTimeout(toastTimer.current);
        }

        toastTimer.current = window.setTimeout(() => setToast(null), 4600);
    }, []);

    useEffect(
        () => () => {
            if (toastTimer.current !== null) {
                window.clearTimeout(toastTimer.current);
            }
            if (layoutTimer.current !== null) {
                window.clearTimeout(layoutTimer.current);
            }
            validationAbort.current?.abort();
        },
        [],
    );

    const collectSchema = useCallback(
        (): Diagram => ({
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
                source_column: edge.data?.source_column ?? null,
                target_column: edge.data?.target_column ?? null,
            })),
            hardcore,
        }),
        [edges, hardcore, nodes],
    );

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

    useEffect(() => {
        validationAbort.current?.abort();
        setValidationState('checking');

        const timer = window.setTimeout(async () => {
            validationAbort.current?.abort();
            const controller = new AbortController();
            validationAbort.current = controller;

            try {
                const response = await fetch(`/orders/${order.id}/validate`, {
                    method: 'POST',
                    credentials: 'same-origin',
                    signal: controller.signal,
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-XSRF-TOKEN': csrfToken(),
                    },
                    body: JSON.stringify({ schema: collectSchema() }),
                });

                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }

                const payload = (await response.json()) as {
                    valid: boolean;
                    errors: string[];
                };

                if (controller.signal.aborted) {
                    return;
                }

                setIssues(mapValidationIssues(payload.errors ?? [], nodes, edges));
                setValidationState(payload.valid ? 'valid' : 'invalid');
            } catch {
                if (!controller.signal.aborted) {
                    setValidationState('idle');
                    showToast('Не удалось проверить схему. Попробуйте ещё раз.');
                }
            }
        }, 400);

        return () => window.clearTimeout(timer);
    }, [collectSchema, edges, nodes, order.id, showToast]);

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

    const onConnect = useCallback(
        (connection: Connection) => {
            const source = nodes.find((node) => node.id === connection.source);
            const target = nodes.find((node) => node.id === connection.target);


            if (!source || !target) {
                return;
            }

            if (source.id === target.id) {
                showToast('Нельзя связать таблицу с самой собой.');

                return;
            }

            const duplicate = edges.some(
                (edge) =>
                    (edge.source === connection.source && edge.target === connection.target) ||
                    (edge.source === connection.target && edge.target === connection.source),
            );

            if (duplicate) {
                showToast('Такая связь уже существует.');

                return;
            }

            const columnIndex = connection.sourceHandle?.startsWith('column:')
                ? Number(connection.sourceHandle.slice('column:'.length))
                : Number.NaN;
            const sourceColumn =
                Number.isInteger(columnIndex) && source.data.columns[columnIndex]
                    ? source.data.columns[columnIndex].name
                    : null;

            const screenPoint = instance?.flowToScreenPosition(target.position);
            const rect = canvasRef.current?.getBoundingClientRect();
            const maxLeft = Math.max((rect?.width ?? 900) - 348, 12);
            const maxTop = Math.max((rect?.height ?? 640) - 380, 12);
            const left = Math.min(
                Math.max((screenPoint?.x ?? 240) - (rect?.left ?? 0) + 24, 12),
                maxLeft,
            );
            const top = Math.min(
                Math.max((screenPoint?.y ?? 120) - (rect?.top ?? 0) + 42, 12),
                maxTop,
            );

            setPending({
                source: source.id,
                target: target.id,
                sourceColumn,
                targetColumn: null,
                relation: '1:N',
                sourceLabel: source.data.table,
                targetLabel: target.data.table,
                x: left,
                y: top,
            });
        },
        [edges, instance, nodes, showToast],
    );

    const confirmRelation = useCallback(() => {
        if (!pending) {
            return;
        }

        const problem = validateRelationDraft(nodes, edges, pending);

        if (problem !== null) {
            showToast(problem);

            return;
        }

        setEdges((current) =>
            addEdge(
                relationEdge(
                    pending.source,
                    pending.target,
                    pending.sourceColumn,
                    pending.targetColumn,
                    pending.relation,
                    `edge-${Date.now().toString(36)}`,
                ),
                current,
            ),
        );
        setPending(null);
    }, [edges, nodes, pending, setEdges, showToast]);

    const handleAutoLayout = useCallback(() => {
        if (nodes.length === 0) {
            return;
        }

        const positioned = layoutTables(nodes, edges);
        setNodes(
            positioned.map((node) => ({
                ...node,
                style: { ...node.style, transition: 'transform 300ms ease' },
            })),
        );

        if (layoutTimer.current !== null) {
            window.clearTimeout(layoutTimer.current);
        }

        layoutTimer.current = window.setTimeout(() => {
            setNodes((current) =>
                current.map((node) => ({
                    ...node,
                    style: { ...node.style, transition: undefined },
                })),
            );
        }, 340);

        window.requestAnimationFrame(() => {
            instance?.fitView({ duration: 300, padding: 0.2 });
        });
    }, [edges, instance, nodes, setNodes]);

    const focusIssue = useCallback(
        (issue: ValidationIssue) => {
            const nodeId = issue.nodeIds[0];

            if (nodeId) {
                setNodes((current) =>
                    current.map((node) => ({ ...node, selected: node.id === nodeId })),
                );
                instance?.fitView({
                    nodes: [{ id: nodeId } as Node],
                    duration: 450,
                    padding: 1.4,
                    maxZoom: 1.15,
                });
            }

            if (issue.edgeIds.length > 0) {
                setEdges((current) =>
                    current.map((edge) => ({
                        ...edge,
                        selected: issue.edgeIds.includes(edge.id),
                    })),
                );
            }
        },
        [instance, setEdges, setNodes],
    );

    const saveSchema = useCallback(() => {
        router.post(
            `/orders/${order.id}/save`,

            { schema: collectSchema() as unknown as FormDataConvertible },
            {
                preserveScroll: true,
                onStart: () => setSaving(true),
                onFinish: () => setSaving(false),
            },
        );
    }, [collectSchema, order.id]);

    const invalidNodeIds = useMemo(
        () => new Set(issues.flatMap((issue) => issue.nodeIds)),
        [issues],
    );
    const invalidEdgeIds = useMemo(
        () => new Set(issues.flatMap((issue) => issue.edgeIds)),
        [issues],
    );
    const invalidColumnsByNode = useMemo(() => {
        const map = new Map<string, Set<string>>();

        for (const issue of issues) {
            for (const nodeId of issue.nodeIds) {
                const columns = map.get(nodeId) ?? new Set<string>();
                issue.columnNames.forEach((column) => columns.add(column));
                map.set(nodeId, columns);
            }
        }

        return map;
    }, [issues]);

    const displayNodes = useMemo(
        () =>
            nodes.map((node) => ({
                ...node,
                data: {
                    ...node.data,
                    invalid: invalidNodeIds.has(node.id),
                    invalidColumns: Array.from(invalidColumnsByNode.get(node.id) ?? []),
                },
            })),
        [connectedIds, edges.length, invalidColumnsByNode, invalidNodeIds, nodes],
    );

    const displayEdges = useMemo(() => {
        const next = edges.map((edge) => {
            if (!invalidEdgeIds.has(edge.id)) {
                return edge;
            }

            return {
                ...edge,
                data: { ...edge.data, invalid: true },
                style: { ...edge.style, stroke: VALIDATION_RED, strokeWidth: 2.2 },
                markerEnd: { type: MarkerType.ArrowClosed, color: VALIDATION_RED },
            };
        });

        if (pending) {
            next.push({
                id: '__relation-draft__',
                source: pending.source,
                target: pending.target,
                type: 'smoothstep',
                label: pending.relation,
                data: {
                    relation: pending.relation,
                    source_column: pending.sourceColumn,
                    target_column: pending.targetColumn,
                },
                deletable: false,
                style: { stroke: GOLD, strokeWidth: 1.6, strokeDasharray: '6 4' },
                markerEnd: { type: MarkerType.ArrowClosed, color: GOLD },
            });
        }

        return next;
    }, [edges, invalidEdgeIds, pending]);

    const pendingSource = pending ? nodes.find((node) => node.id === pending.source) : null;
    const pendingTarget = pending ? nodes.find((node) => node.id === pending.target) : null;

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
                            onClick={handleAutoLayout}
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
                                        {item.kind === 'attribute' ? item.type : item.hint}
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
                    ref={canvasRef}
                    className="relative min-h-0 min-w-0 flex-1"
                    onDrop={handleDrop}
                    onDragOver={(event) => {
                        event.preventDefault();
                        event.dataTransfer.dropEffect = 'move';
                    }}
                >

                    <div className="absolute right-3 top-3 z-20 flex flex-wrap items-center justify-end gap-2">
                        {validationState === 'valid' && (
                            <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300/25 bg-emerald-400/[0.08] px-2.5 py-2 font-mono text-[10px] text-emerald-300/90">
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.4"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                >
                                    <path d="M5 12.5l4.5 4.5L19 7" />
                                </svg>
                                Схема корректна
                            </span>
                        )}

                        {validationState === 'checking' && (
                            <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-ink-950/80 px-2.5 py-2 font-mono text-[10px] text-slate-500">
                                <span className="h-2 w-2 animate-pulse rounded-full bg-[#c9a961]" />
                                Проверка…
                            </span>
                        )}

                        {validationState === 'invalid' && (
                            <button
                                type="button"
                                onClick={() => setPanelOpen((value) => !value)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#b57d76]/40 bg-[#b57d76]/10 px-2.5 py-2 font-mono text-[10px] text-[#e0b2ad] transition hover:bg-[#b57d76]/20"
                            >
                                <span className="h-1.5 w-1.5 rounded-full bg-[#b57d76]" />
                                Ошибки: {issues.length}
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={handleAutoLayout}
                            disabled={nodes.length === 0}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#c9a961]/35 bg-[#c9a961]/10 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#dcc58f] transition hover:border-[#c9a961]/60 hover:bg-[#c9a961]/15 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="h-3 w-3"
                                aria-hidden="true"
                            >
                                <rect x="3.5" y="4" width="7" height="6" rx="1.2" />
                                <rect x="13.5" y="14" width="7" height="6" rx="1.2" />
                                <path d="M10.5 7h3a2 2 0 0 1 2 2v5" />
                            </svg>
                            Разложить
                        </button>
                    </div>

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
                            nodes={displayNodes}
                            edges={displayEdges}
                            onNodesChange={onNodesChange}
                            onEdgesChange={onEdgesChange}
                            onConnect={onConnect}
                            onPaneClick={() => setPending(null)}
                            onInit={setInstance}
                            nodeTypes={nodeTypes}
                            fitView
                            fitViewOptions={{ padding: 0.2, minZoom: 0.85 }}
                            minZoom={0.25}
                            maxZoom={1.75}

                            deleteKeyCode={['Backspace', 'Удалить']}
                            connectionLineStyle={{
                                stroke: GOLD,
                                strokeWidth: 1.6,
                                strokeDasharray: '6 4',
                            }}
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

                    {validationState === 'invalid' && issues.length > 0 && (
                        <div className="absolute bottom-4 left-4 right-4 z-20 sm:right-44">
                            <div className="overflow-hidden rounded-xl border border-[#b57d76]/35 bg-ink-950/95 shadow-panel backdrop-blur">
                                <button
                                    type="button"
                                    onClick={() => setPanelOpen((value) => !value)}
                                    className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left"
                                    aria-expanded={panelOpen}
                                >
                                    <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#e0b2ad]">
                                        <span className="h-1.5 w-1.5 rounded-full bg-[#b57d76]" />
                                        Ошибки схемы · {issues.length}
                                    </span>
                                    <span className="font-mono text-[10px] text-slate-500">
                                        {panelOpen ? 'Свернуть' : 'Развернуть'}
                                    </span>
                                </button>

                                {panelOpen && (
                                    <ul className="max-h-40 overflow-y-auto border-t border-[#b57d76]/20">
                                        {issues.map((issue) => (
                                            <li key={issue.id}>
                                                <button
                                                    type="button"
                                                    onClick={() => focusIssue(issue)}
                                                    className="flex w-full items-start gap-2 px-3 py-2 text-left text-[11px] leading-relaxed text-slate-300 transition hover:bg-[#b57d76]/10 hover:text-white"
                                                >
                                                    <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-[#b57d76]" />
                                                    {issue.message}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    )}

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

                    {pending && (
                        <div
                            role="dialog"
                            aria-label="Настройка связи"
                            className="absolute z-40 w-[324px] overflow-hidden rounded-xl border border-[#c9a961]/35 bg-ink-950/95 shadow-panel backdrop-blur-xl"
                            style={{ left: pending.x, top: pending.y }}
                            onPointerDown={(event) => event.stopPropagation()}
                        >
                            <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-3.5 py-3">
                                <div>
                                    <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-[#c9a961]/80">
                                        Новая связь
                                    </p>
                                    <p className="mt-1 font-mono text-[11px] text-slate-200">
                                        {pending.sourceLabel} → {pending.targetLabel}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setPending(null)}
                                    aria-label="Закрыть"
                                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-500 transition hover:bg-white/[0.06] hover:text-white"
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

                            <div className="space-y-3 px-3.5 py-3">
                                <label className="block">
                                    <span className="mono-label text-[9px]">Колонка источника</span>
                                    <select
                                        value={pending.sourceColumn ?? ''}
                                        onChange={(event) =>
                                            setPending((current) =>
                                                current
                                                    ? {
                                                          ...current,
                                                          sourceColumn: event.target.value || null,
                                                      }
                                                    : current,
                                            )
                                        }
                                        className="mt-1 w-full rounded-lg border border-white/10 bg-ink-900 px-2 py-1.5 font-mono text-[10.5px] text-slate-200 outline-none focus:border-[#c9a961]/50"
                                    >
                                        <option value="">Вся таблица</option>
                                        {pendingSource?.data.columns.map((column) => (
                                            <option key={column.name} value={column.name}>
                                                {column.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label className="block">
                                    <span className="mono-label text-[9px]">
                                        Колонка цели (необязательно)
                                    </span>
                                    <select
                                        value={pending.targetColumn ?? ''}
                                        onChange={(event) =>
                                            setPending((current) =>
                                                current
                                                    ? {
                                                          ...current,
                                                          targetColumn: event.target.value || null,
                                                      }
                                                    : current,
                                            )
                                        }
                                        className="mt-1 w-full rounded-lg border border-white/10 bg-ink-900 px-2 py-1.5 font-mono text-[10.5px] text-slate-200 outline-none focus:border-[#c9a961]/50"
                                    >
                                        <option value="">Вся таблица</option>
                                        {pendingTarget?.data.columns.map((column) => (
                                            <option key={column.name} value={column.name}>
                                                {column.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <div>
                                    <span className="mono-label text-[9px]">Тип связи</span>
                                    <div className="mt-1 grid grid-cols-3 gap-1">
                                        {(
                                            [
                                                ['1:1', '1:1'],
                                                ['1:N', '1:N'],
                                                ['M:N', 'M:N'],
                                            ] as Array<[RelationType, string]>
                                        ).map(([relation, label]) => (
                                            <button
                                                key={relation}
                                                type="button"
                                                onClick={() =>
                                                    setPending((current) =>
                                                        current ? { ...current, relation } : current,
                                                    )
                                                }
                                                className={`rounded-md border px-2 py-1.5 font-mono text-[10px] transition ${
                                                    pending.relation === relation
                                                        ? 'border-[#c9a961]/60 bg-[#c9a961]/15 text-[#e8d7a8]'
                                                        : 'border-white/10 bg-white/[0.02] text-slate-500 hover:text-slate-200'
                                                }`}
                                            >
                                                {label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <p className="font-mono text-[9px] leading-relaxed text-slate-600">
                                    Золотая точка у колонки задаёт начало связи; цель — любая
                                    таблица.
                                </p>
                            </div>

                            <div className="flex gap-2 border-t border-white/[0.07] px-3.5 py-3">
                                <button
                                    type="button"
                                    onClick={() => setPending(null)}
                                    className="btn-ghost flex-1 py-1.5 text-[11px]"
                                >
                                    Отмена
                                </button>
                                <button
                                    type="button"
                                    onClick={confirmRelation}
                                    className="flex-1 rounded-lg bg-[#c9a961] px-3 py-1.5 text-[11px] font-semibold text-ink-950 transition hover:bg-[#d6ba7a]"
                                >
                                    Создать связь
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>


            {toast && (
                <div
                    role="status"
                    aria-live="polite"
                    className="fixed bottom-6 left-1/2 z-[80] w-[min(92vw,460px)] -translate-x-1/2 rounded-xl border border-[#b57d76]/40 bg-ink-950/95 px-4 py-3 text-center text-[11.5px] leading-relaxed text-slate-200 shadow-panel backdrop-blur-xl"
                >
                    {toast}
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
