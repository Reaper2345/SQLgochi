import assert from 'node:assert/strict';
import test from 'node:test';
import { layoutTables } from './erLayout.ts';

function node(id: string) {
    return { id, type: 'table', position: { x: 0, y: 0 }, data: { table: id, columns: [] } };
}

function edge(source: string, target: string, relation = '1:N') {
    return { id: `${source}-${target}`, source, target, type: 'smoothstep', data: { relation } };
}

test('lays out a three-table chain by longest-path depth', () => {
    const nodes = [node('authors'), node('books'), node('loans')];
    const result = layoutTables(nodes, [edge('authors', 'books'), edge('books', 'loans')]);
    const byId = new Map(result.map((item) => [item.id, item.position]));

    assert.equal(byId.get('authors')?.x, 0);
    assert.equal(byId.get('books')?.x, 320);
    assert.equal(byId.get('loans')?.x, 640);
    assert.equal(byId.get('authors')?.y, 0);
    assert.equal(byId.get('books')?.y, 0);
    assert.equal(byId.get('loans')?.y, 0);
});

test('lays out a diamond graph with two centred middle nodes', () => {
    const nodes = [node('a'), node('b'), node('c'), node('d')];
    const result = layoutTables(nodes, [
        edge('a', 'b'),
        edge('a', 'c'),
        edge('b', 'd'),
        edge('c', 'd'),
    ]);
    const byId = new Map(result.map((item) => [item.id, item.position]));

    assert.equal(byId.get('a')?.x, 0);
    assert.equal(byId.get('b')?.x, 320);
    assert.equal(byId.get('c')?.x, 320);
    assert.equal(byId.get('d')?.x, 640);
    assert.deepEqual([byId.get('b')?.y, byId.get('c')?.y].sort((left, right) => Number(left) - Number(right)), [0, 220]);
});

test('falls back to a grid for a cyclic graph without throwing', () => {
    const nodes = [node('a'), node('b'), node('c')];
    let result: ReturnType<typeof layoutTables> = [];

    assert.doesNotThrow(() => {
        result = layoutTables(nodes, [edge('a', 'b'), edge('b', 'a')]);
    });

    assert.equal(result.length, 3);
    assert.equal(result[0].position.x, 0);
    assert.equal(result[1].position.x, 320);
    assert.equal(result[2].position.x, 640);
});
