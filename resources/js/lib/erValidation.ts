import type { Edge, Node } from 'reactflow';
import type { RelationType, TableNodeData } from '../types/builder';

export interface ValidationIssue {
    id: string;
    message: string;
    nodeIds: string[];
    columnNames: string[];
    edgeIds: string[];
}

export interface RelationDraft {
    source: string;
    target: string;
    sourceColumn: string | null;
    targetColumn: string | null;
    relation: RelationType;
}

function hasForeignKey(node: Node<TableNodeData>): boolean {
    return node.data.columns.some((column) => column.name !== 'id' && /_id$/.test(column.name));
}

/**
 * Mirrors the connect-time checks that SchemaValidatorService applies to a
 * relationship. Kept client-side so the drag interaction can reject obviously
 * invalid edges without a round-trip.
 */
export function validateRelationDraft(
    nodes: Node<TableNodeData>[],
    edges: Edge[],
    draft: RelationDraft,
): string | null {
    const source = nodes.find((node) => node.id === draft.source);
    const target = nodes.find((node) => node.id === draft.target);

    if (!source || !target) {
        return 'Не удалось определить таблицы связи.';
    }

    if (source.id === target.id) {
        return 'Нельзя связать таблицу с самой собой.';
    }

    const duplicate = edges.some(
        (edge) =>
            (edge.source === draft.source && edge.target === draft.target) ||
            (edge.source === draft.target && edge.target === draft.source),
    );

    if (duplicate) {
        return 'Такая связь уже существует.';
    }

    if (draft.relation === '1:N' && !hasForeignKey(target)) {
        return `Связь ${source.data.table} → ${target.data.table}: у таблицы ${target.data.table} нет внешнего ключа на ${source.data.table}`;
    }

    if (draft.relation === '1:1' && !hasForeignKey(target) && !hasForeignKey(source)) {
        return `Связь 1:1 ${source.data.table} → ${target.data.table}: ни одна из таблиц не хранит внешний ключ`;
    }

    return null;
}

/**
 * The existing validator returns plain strings. Attach them to the current
 * canvas objects so the node/column/edge highlights do not need a second API.
 */
export function mapValidationIssues(
    errors: string[],
    nodes: Node<TableNodeData>[],
    edges: Edge[],
): ValidationIssue[] {
    return errors.map((message, index) => {
        const haystack = message.toLowerCase();
        const matchedNodes = nodes.filter((node) =>
            haystack.includes(node.data.table.toLowerCase()),
        );
        const nodeIds = matchedNodes.map((node) => node.id);
        const columnNames = new Set<string>();

        for (const node of matchedNodes) {
            for (const column of node.data.columns) {
                if (column.name && haystack.includes(column.name.toLowerCase())) {
                    columnNames.add(column.name);
                } else if (/внешн/i.test(message) && column.name !== 'id' && /_id$/.test(column.name)) {
                    columnNames.add(column.name);
                }
            }
        }

        const edgeIds = edges
            .filter((edge) => {
                const source = nodes.find((node) => node.id === edge.source);
                const target = nodes.find((node) => node.id === edge.target);

                return Boolean(
                    source &&
                        target &&
                        haystack.includes(source.data.table.toLowerCase()) &&
                        haystack.includes(target.data.table.toLowerCase()),
                );
            })
            .map((edge) => edge.id);

        return {
            id: `issue-${index}`,
            message,
            nodeIds,
            columnNames: Array.from(columnNames),
            edgeIds,
        };
    });
}
