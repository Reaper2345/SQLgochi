import { createContext, useContext } from 'react';
import type { SchemaColumn } from '../../types/builder';

/**
 * Mutations for a table card. React Flow keeps the canvas under our control
 * (`useNodesState`), so nodes must never write to the store directly — they go
 * through these callbacks, which update the single source of truth.
 */
export interface NodeActions {
    renameTable: (id: string, table: string) => void;
    addColumn: (id: string) => void;
    updateColumn: (id: string, index: number, next: Partial<SchemaColumn>) => void;
    removeColumn: (id: string, index: number) => void;
    removeTable: (id: string) => void;
}

const NodeActionsContext = createContext<NodeActions | null>(null);

export const NodeActionsProvider = NodeActionsContext.Provider;

export function useNodeActions(): NodeActions {
    const actions = useContext(NodeActionsContext);

    if (!actions) {
        throw new Error('useNodeActions must be used inside a NodeActionsProvider');
    }

    return actions;
}
