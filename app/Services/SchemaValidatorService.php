<?php

namespace App\Services;

use Illuminate\Support\Str;

/**
 * Compares the diagram the player built with the schema the client asked for.
 */
class SchemaValidatorService
{
    /**
     * @param  array{nodes?: array, edges?: array}  $userSchema
     * @param  array{tables?: array}  $targetSchema
     * @param  array<int, array{id?: string, type?: string, description?: string}>  $trapBlocks
     * @return true|array<int, string>
     */
    public function validate(array $userSchema, array $targetSchema, array $trapBlocks = []): true|array
    {
        $errors = [];

        $userTables = $this->userTables($userSchema);
        $targetTables = $targetSchema['tables'] ?? [];

        $userByName = [];
        $userById = [];

        foreach ($userTables as $table) {
            if (isset($userByName[$table['key']])) {
                $errors[] = "Дубликат таблицы: {$table['raw']}";
            }

            $userByName[$table['key']] = $table;
            $userById[$table['id']] = $table;
        }

        $errors = array_merge($errors, $this->checkRequiredTables($targetTables, $userByName));
        $errors = array_merge($errors, $this->checkTraps($trapBlocks, $userByName, $targetTables));
        $errors = array_merge($errors, $this->checkForeignKeys($targetTables, $userByName, $userSchema));
        $errors = array_merge($errors, $this->checkRelations($userSchema, $userById));

        return $errors === [] ? true : array_values(array_unique($errors));
    }

    /**
     * @return array<int, array{id: string, raw: string, key: string, columns: array<int, string>}>
     */
    private function userTables(array $userSchema): array
    {
        $tables = [];

        foreach ($userSchema['nodes'] ?? [] as $node) {
            $raw = trim((string) ($node['table'] ?? ''));

            if ($raw === '') {
                continue;
            }

            $tables[] = [
                'id' => (string) ($node['id'] ?? ''),
                'raw' => $raw,
                'key' => $this->normalize($raw),
                'columns' => array_values(array_filter(array_map(
                    fn ($column) => $this->normalize((string) ($column['name'] ?? '')),
                    $node['columns'] ?? [],
                ))),
            ];
        }

        return $tables;
    }

    /**
     * Every table named in the client blueprint must be on the canvas.
     */
    private function checkRequiredTables(array $targetTables, array $userByName): array
    {
        $errors = [];

        foreach ($targetTables as $targetTable) {
            $key = $this->normalize((string) ($targetTable['name'] ?? ''));

            if ($key !== '' && ! isset($userByName[$key])) {
                $errors[] = "Отсутствует обязательная таблица: {$targetTable['name']}";
            }
        }

        return $errors;
    }

    /**
     * Trap blocks must never become real tables. None of them is marked in the UI,
     * so a player only learns about them here.
     */
    private function checkTraps(array $trapBlocks, array $userByName, array $targetTables): array
    {
        $errors = [];
        $targetKeys = array_map(
            fn ($table) => $this->normalize((string) ($table['name'] ?? '')),
            $targetTables,
        );

        $trapKeys = [];

        foreach ($trapBlocks as $trap) {
            $id = (string) ($trap['id'] ?? '');
            $label = $id !== '' ? $this->humanize($id) : '';

            if ($label === '') {
                continue;
            }

            foreach (array_unique([$this->normalize($label), $this->normalize($id)]) as $key) {
                if ($key === '') {
                    continue;
                }

                $trapKeys[$key] = true;

                if (isset($userByName[$key])) {
                    $errors[] = "Лишняя таблица: {$label}";
                }
            }
        }

        // Anything that is neither part of the blueprint nor a known trap is extra.
        foreach ($userByName as $key => $table) {
            if (in_array($key, $targetKeys, true) || isset($trapKeys[$key])) {
                continue;
            }

            $errors[] = "Лишняя таблица: {$table['raw']}";
        }

        return $errors;
    }

    /**
     * Every foreign key from the blueprint must be represented by an arrow on the canvas.
     */
    private function checkForeignKeys(array $targetTables, array $userByName, array $userSchema): array
    {
        $errors = [];

        foreach ($targetTables as $targetTable) {
            $childKey = $this->normalize((string) ($targetTable['name'] ?? ''));

            foreach ($targetTable['columns'] ?? [] as $column) {
                $reference = $column['foreign_key'] ?? null;

                if (! is_string($reference) || ! str_contains($reference, '.')) {
                    continue;
                }

                [$parentRaw] = explode('.', $reference, 2);
                $parentKey = $this->normalize($parentRaw);

                if ($parentKey === '' || $parentKey === $childKey) {
                    continue;
                }

                $child = $userByName[$childKey] ?? null;
                $parent = $userByName[$parentKey] ?? null;

                // Missing tables are already reported; a missing arrow needs both ends.
                if ($child === null || $parent === null) {
                    continue;
                }

                if (! $this->edgeExists($userSchema, $child['id'], $parent['id'])) {
                    $errors[] = "Не хватает связи: {$targetTable['name']} → {$parentRaw}";
                }
            }
        }

        return $errors;
    }

    /**
     * A 1:N (or 1:1) arrow must land on a table that actually carries a foreign key.
     */
    private function checkRelations(array $userSchema, array $userById): array
    {
        $errors = [];

        foreach ($userSchema['edges'] ?? [] as $edge) {
            $relation = (string) ($edge['relation'] ?? '');
            $source = $userById[(string) ($edge['source'] ?? '')] ?? null;
            $target = $userById[(string) ($edge['target'] ?? '')] ?? null;

            if ($source === null || $target === null) {
                continue;
            }

            if ($relation === '1:N') {
                if (! $this->hasForeignKeyColumn($target['columns'])) {
                    $errors[] = "Связь {$source['raw']} → {$target['raw']}: у таблицы {$target['raw']} нет внешнего ключа на {$source['raw']}";
                }

                continue;
            }

            if ($relation === '1:1') {
                $hasKey = $this->hasForeignKeyColumn($target['columns'])
                    || $this->hasForeignKeyColumn($source['columns']);

                if (! $hasKey) {
                    $errors[] = "Связь 1:1 {$source['raw']} → {$target['raw']}: ни одна из таблиц не хранит внешний ключ";
                }
            }
        }

        return $errors;
    }

    private function edgeExists(array $userSchema, string $leftId, string $rightId): bool
    {
        foreach ($userSchema['edges'] ?? [] as $edge) {
            $source = (string) ($edge['source'] ?? '');
            $target = (string) ($edge['target'] ?? '');

            if (($source === $leftId && $target === $rightId) || ($source === $rightId && $target === $leftId)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Basic FK check: the "many" side of a relation must own at least one `*_id` column.
     */
    private function hasForeignKeyColumn(array $columns): bool
    {
        foreach ($columns as $column) {
            if ($column !== 'id' && preg_match('/_id$/', $column) === 1) {
                return true;
            }
        }

        return false;
    }

    private function normalize(string $value): string
    {
        return Str::of($value)->lower()->replaceMatches('/[^a-z0-9]+/', '_')->trim('_')->toString();
    }

    private function humanize(string $value): string
    {
        return Str::of($value)->replaceMatches('/[_-]+/', ' ')->title()->trim()->toString();
    }
}
