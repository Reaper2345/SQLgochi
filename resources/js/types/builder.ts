export type RelationType = '1:1' | '1:N' | 'M:N';

export type TrapSeverity = 'low' | 'medium' | 'high';

export interface TargetColumn {
    name: string;
    type?: string;
    primary_key?: boolean;
    foreign_key?: string;
    unique?: boolean;
    nullable?: boolean;
}

export interface TargetTable {
    name: string;
    columns: TargetColumn[];
}

export interface TargetSchema {
    tables: TargetTable[];
}

export interface TrapBlock {
    id: string;
    type: string;
    description: string;
    severity: TrapSeverity | string;
}

export interface OrderPayload {
    id: number;
    title: string;
    description: string;
    difficulty: 'easy' | 'hard';
    reward: number;
    status: string;
    sandbox_schema?: string | null;
    target_schema: TargetSchema | null;
    trap_blocks: TrapBlock[];
    user_schema: Diagram | null;
}

export interface SchemaColumn {
    name: string;
    type: string;
}

/** Data carried by every table card on the canvas. */
export interface TableNodeData {
    table: string;
    columns: SchemaColumn[];
    unconnected?: boolean;
    invalid?: boolean;
    invalidColumns?: string[];

}

export interface DiagramNode {
    id: string;
    table: string;
    columns: SchemaColumn[];
    position?: { x: number; y: number };
}

export interface DiagramEdge {
    id?: string;
    source: string;
    target: string;
    relation: RelationType;
    source_column?: string | null;
    target_column?: string | null;
}

export interface Diagram {
    nodes: DiagramNode[];
    edges: DiagramEdge[];
    hardcore?: boolean;
}

export type PaletteItem =
    | { kind: 'entity'; key: string; label: string; hint: string; columns: SchemaColumn[] }
    | { kind: 'attribute'; key: string; label: string; hint: string; type: string };

export interface TerminalOrder {
    id: number;
    title: string;
    description: string;
    difficulty: 'easy' | 'hard';
    reward: number;
    status: string;
    target_schema: TargetSchema | null;
    user_schema: Diagram | null;
}

export interface QueryExample {
    label: string;
    sql: string;
}

export interface QueryResult {
    kind: 'select' | 'write';
    columns?: string[];
    rows?: Array<Record<string, unknown>>;
    row_count?: number;
    message?: string;
}
