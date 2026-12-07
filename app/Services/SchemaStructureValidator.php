<?php

namespace App\Services;

use Illuminate\Support\Str;

/**
 * Structural checks shared by the admin order editor and the player's ER
 * canvas. These run before the semantic SchemaValidatorService checks so a
 * duplicate table/column/node ID can never reach the sandbox provisioner.
 */
class SchemaStructureValidator
{
    private const IDENTIFIER = '/^[A-Za-z_][A-Za-z0-9_]*$/';

    /**
     * @return array<int, string>
     */
    public function validateTargetSchema(array $schema): array
    {
        if (! isset($schema['tables']) || ! is_array($schema['tables'])) {
            return ['JSON схемы должен содержать массив tables.'];
        }

        return $this->validateTables($schema['tables'], 'target_schema', 'name');
    }

    /**
     * @return array<int, string>
     */
    public function validateUserSchema(array $schema): array
    {
        $errors = [];
        $nodes = $schema['nodes'] ?? null;

        if (! is_array($nodes)) {
            return ['Схема должна содержать массив nodes.'];
        }

        $seenNodeIds = [];

        foreach ($nodes as $index => $node) {
            if (! is_array($node)) {
                $errors[] = "Узел #{$index}: ожидался объект.";
                continue;
            }

            $id = trim((string) ($node['id'] ?? ''));

            if ($id === '') {
                $errors[] = "Узел #{$index}: не указан ID.";
            } elseif (isset($seenNodeIds[$id])) {
                $errors[] = "Дубликат ID узла: {$id}";
            } else {
                $seenNodeIds[$id] = true;
            }
        }

        $errors = array_merge($errors, $this->validateTables($nodes, 'schema', 'table'));

        $edges = $schema['edges'] ?? [];

        if (! is_array($edges)) {
            return array_merge($errors, ['Схема должна содержать массив edges.']);
        }

        $seenEdgeIds = [];

        foreach ($edges as $index => $edge) {
            if (! is_array($edge)) {
                $errors[] = "Связь #{$index}: ожидался объект.";
                continue;
            }

            $edgeId = trim((string) ($edge['id'] ?? ''));

            if ($edgeId !== '') {
                if (isset($seenEdgeIds[$edgeId])) {
                    $errors[] = "Дубликат ID связи: {$edgeId}";
                }

                $seenEdgeIds[$edgeId] = true;
            }

            foreach (['source', 'target'] as $end) {
                $nodeId = trim((string) ($edge[$end] ?? ''));

                if ($nodeId === '') {
                    $errors[] = "Связь #{$index}: не указан {$end}.";
                } elseif (! isset($seenNodeIds[$nodeId])) {
                    $errors[] = "Связь #{$index}: узел {$nodeId} не найден.";
                }
            }

            if (! in_array((string) ($edge['relation'] ?? ''), ['1:1', '1:N', 'M:N'], true)) {
                $errors[] = "Связь #{$index}: неизвестный тип связи.";
            }
        }

        return array_values(array_unique($errors));
    }

    /**
     * @param  array<int, mixed>  $tables
     * @return array<int, string>
     */
    private function validateTables(array $tables, string $field, string $nameKey): array
    {
        $errors = [];
        $seenNames = [];
        $seenTableIds = [];
        $seenColumnIds = [];

        foreach ($tables as $index => $table) {
            if (! is_array($table)) {
                $errors[] = "Таблица #{$index}: ожидался объект.";
                continue;
            }

            $name = trim((string) ($table[$nameKey] ?? ''));

            if ($name === '') {
                $errors[] = "Таблица #{$index}: не указано имя.";
            } elseif (preg_match(self::IDENTIFIER, $name) !== 1) {
                $errors[] = "Таблица «{$name}»: имя должно содержать только латиницу, цифры и _.";
            } elseif (strlen(trim($name, '_')) > 48 || trim($name, '_') === '') {
                $errors[] = "Таблица «{$name}»: имя должно быть от 1 до 48 символов.";
            } else {
                $key = Str::lower(trim($name, '_'));

                if (isset($seenNames[$key])) {
                    $errors[] = "Дубликат имени таблицы: {$name}";
                }

                $seenNames[$key] = true;
            }

            $tableId = trim((string) ($table['id'] ?? ''));

            if ($tableId !== '') {
                if (isset($seenTableIds[$tableId])) {
                    $errors[] = "Дубликат ID таблицы: {$tableId}";
                }

                $seenTableIds[$tableId] = true;
            }

            $columns = $table['columns'] ?? [];

            if (! is_array($columns)) {
                $errors[] = "Таблица «{$name}»: columns должен быть массивом.";
                continue;
            }

            $seenColumns = [];

            foreach ($columns as $columnIndex => $column) {
                if (! is_array($column)) {
                    $errors[] = "Таблица «{$name}», колонка #{$columnIndex}: ожидался объект.";
                    continue;
                }

                $columnName = trim((string) ($column['name'] ?? ''));

                if ($columnName === '') {
                    $errors[] = "Таблица «{$name}», колонка #{$columnIndex}: не указано имя.";
                    continue;
                }

                if (preg_match(self::IDENTIFIER, $columnName) !== 1) {
                    $errors[] = "Колонка «{$columnName}»: имя должно содержать только латиницу, цифры и _.";
                    continue;
                }

                if (strlen(trim($columnName, '_')) > 48 || trim($columnName, '_') === '') {
                    $errors[] = "Колонка «{$columnName}»: имя должно быть от 1 до 48 символов.";
                    continue;
                }

                $columnKey = Str::lower(trim($columnName, '_'));

                if (isset($seenColumns[$columnKey])) {
                    $errors[] = "Таблица «{$name}»: дубликат колонки {$columnName}.";
                }

                $seenColumns[$columnKey] = true;

                $columnId = trim((string) ($column['id'] ?? ''));

                if ($columnId !== '') {
                    if (isset($seenColumnIds[$columnId])) {
                        $errors[] = "Дубликат ID колонки: {$columnId}";
                    }

                    $seenColumnIds[$columnId] = true;
                }
            }
        }

        return $errors;
    }
}
