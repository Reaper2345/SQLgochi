import type { Edge, Node } from 'reactflow';

const COLUMN_GAP = 320;
const ROW_GAP = 220;
const GRID_COLUMNS = 3;

function grid(nodes: Node[]): Node[] {
    return nodes.map((node, index) => ({
        ...node,
        position: {
            x: (index % GRID_COLUMNS) * COLUMN_GAP,
            y: Math.floor(index / GRID_COLUMNS) * ROW_GAP,
        },
    }));
}

/**
 * Layered DAG layout with a deterministic grid fallback for cyclic diagrams.
 * Many-to-many edges are ignored for layering so a single M:N relation cannot
 * create a false cycle; any real cycle still falls back to the grid.
 */
export function layoutTables(nodes: Node[], edges: Edge[]): Node[] {
    if (nodes.length === 0) {
        return [];
    }

    const ids = new Set(nodes.map((node) => node.id));
    const depth = new Map<string, number>(nodes.map((node) => [node.id, 0]));
    const indegree = new Map<string, number>(nodes.map((node) => [node.id, 0]));
    const children = new Map<string, string[]>(nodes.map((node) => [node.id, []]));
    const seen = new Set<string>();

    for (const edge of edges) {
        if (!ids.has(edge.source) || !ids.has(edge.target) || edge.source === edge.target) {
            continue;
        }

        if (edge.data?.relation === 'M:N') {
            continue;
        }

        const key = `${edge.source}->${edge.target}`;

        if (seen.has(key)) {
            continue;
        }

        seen.add(key);
        children.get(edge.source)?.push(edge.target);
        indegree.set(edge.target, (indegree.get(edge.target) ?? 0) + 1);
    }

    const queue = nodes.filter((node) => (indegree.get(node.id) ?? 0) === 0).map((node) => node.id);
    const order: string[] = [];

    for (let cursor = 0; cursor < queue.length; cursor += 1) {
        const id = queue[cursor];
        order.push(id);

        for (const child of children.get(id) ?? []) {
            const next = (indegree.get(child) ?? 0) - 1;
            indegree.set(child, next);

            if (next === 0) {
                queue.push(child);
            }
        }
    }

    if (order.length !== nodes.length) {
        return grid(nodes);
    }

    for (const id of order) {
        const current = depth.get(id) ?? 0;

        for (const child of children.get(id) ?? []) {
            depth.set(child, Math.max(depth.get(child) ?? 0, current + 1));
        }
    }

    const layers = new Map<number, string[]>();

    for (const node of nodes) {
        const layer = depth.get(node.id) ?? 0;
        layers.set(layer, [...(layers.get(layer) ?? []), node.id]);
    }

    const tallestLayer = Math.max(...Array.from(layers.values(), (layer) => layer.length));
    const totalHeight = (tallestLayer - 1) * ROW_GAP;

    return nodes.map((node) => {
        const layer = depth.get(node.id) ?? 0;
        const members = layers.get(layer) ?? [node.id];
        const index = members.indexOf(node.id);
        const layerHeight = (members.length - 1) * ROW_GAP;

        return {
            ...node,
            position: {
                x: layer * COLUMN_GAP,
                y: (totalHeight - layerHeight) / 2 + index * ROW_GAP,
            },
        };
    });
}
