<?php

namespace App\Services;

use App\Models\Order;
use App\Models\User;
use Illuminate\Support\Facades\Log;
use PDO;
use PDOException;
use RuntimeException;

/**
 * Materialises the player's diagram into a throw-away MySQL schema.
 */
class SandboxService
{
    public const PREFIX = 'sandbox_user_';

    private const TYPE_PATTERN = '/^(bigint|int|integer|smallint|tinyint|mediumint|varchar\(\d{1,4}\)|char\(\d{1,4}\)|text|tinytext|mediumtext|longtext|timestamp|datetime|date|time|year|decimal\(\d{1,3},\s?\d{1,3}\)|numeric\(\d{1,3},\s?\d{1,3}\)|float|double|real|boolean|bool|json|blob)$/i';

    public function schemaName(User $user, Order $order): string
    {
        return self::PREFIX.$user->id.'_'.$order->id;
    }

    /**
     * Rebuild the sandbox from scratch and return its schema name.
     *
     * @throws PDOException|RuntimeException
     */
    public function provision(User $user, Order $order, array $userSchema): string
    {
        $schema = $this->schemaName($user, $order);
        $this->assertSchemaName($schema);

        $root = $this->pdo();
        $root->exec("DROP DATABASE IF EXISTS `{$schema}`");
        $root->exec("CREATE DATABASE `{$schema}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");

        $pdo = $this->pdo($schema);

        $tablesByNode = [];

        foreach ($userSchema['nodes'] ?? [] as $node) {
            $table = $this->sanitizeIdentifier((string) ($node['table'] ?? ''));

            if ($table === '') {
                continue;
            }

            $pdo->exec($this->createTableSql($table, $node));
            $tablesByNode[(string) ($node['id'] ?? '')] = $table;
        }

        foreach ($userSchema['edges'] ?? [] as $edge) {
            $relation = (string) ($edge['relation'] ?? '');

            if (! in_array($relation, ['1:N', '1:1'], true)) {
                continue;
            }

            $this->addForeignKey($pdo, $edge, $tablesByNode);
        }

        return $schema;
    }

    public function drop(string $schema): void
    {
        $this->assertSchemaName($schema);
        $this->pdo()->exec("DROP DATABASE IF EXISTS `{$schema}`");
    }

    /**
     * @return array{kind: string, columns?: array, rows?: array, row_count?: int, message?: string}
     */
    public function query(string $schema, string $sql): array
    {
        $this->assertSchemaName($schema);

        $pdo = $this->pdo($schema);
        $statement = $pdo->query($sql);

        if ($statement === false) {
            throw new RuntimeException('Песочница отклонила запрос.');
        }

        $columns = [];

        for ($index = 0; $index < $statement->columnCount(); $index++) {
            $meta = $statement->getColumnMeta($index);
            $columns[] = $meta['name'] ?? "column_{$index}";
        }

        if ($columns !== []) {
            $rows = $statement->fetchAll(PDO::FETCH_ASSOC);

            return [
                'kind' => 'select',
                'columns' => $columns,
                'rows' => array_slice($rows, 0, 200),
                'row_count' => count($rows),
            ];
        }

        $affected = $statement->rowCount();

        return [
            'kind' => 'write',
            'row_count' => $affected,
            'message' => "Запрос выполнен. Затронуто строк: {$affected}",
        ];
    }

    public function pdo(?string $schema = null): PDO
    {
        // Для песочниц можно выделить отдельного MySQL-пользователя с правами только на sandbox_user_*.
        $config = config('database.connections.sandbox') ?? config('database.connections.mysql');
        $appUser = (string) config('database.connections.mysql.username', '');

        if (app()->environment('production') && (string) ($config['username'] ?? '') === $appUser) {
            throw new RuntimeException('Sandbox DB must use a separate least-privilege MySQL user.');
        }

        $dsn = sprintf(
            'mysql:host=%s;port=%s;charset=utf8mb4',
            $config['host'] ?? '127.0.0.1',
            $config['port'] ?? 3306,
        );

        if ($schema !== null) {
            $dsn .= ';dbname='.$schema;
        }

        $pdo = new PDO($dsn, $config['username'] ?? 'root', $config['password'] ?? '', [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_TIMEOUT => 5,
        ]);

        // MySQL calls it MAX_EXECUTION_TIME, MariaDB calls it
        // max_statement_time. The VPS runs MariaDB, so fall back gracefully
        // instead of breaking every sandbox query with an unknown variable.
        try {
            $pdo->exec('SET SESSION MAX_EXECUTION_TIME=4000');
        } catch (\PDOException) {
            try {
                $pdo->exec('SET SESSION max_statement_time=4');
            } catch (\PDOException) {
                // The server does not support a statement timeout; queries are
                // still limited by the guarded SQL allow-list.
            }
        }

        return $pdo;
    }

    private function createTableSql(string $table, array $node): string
    {
        $definitions = ['`id` BIGINT NOT NULL AUTO_INCREMENT'];
        $indexes = [];
        $seen = ['id' => true];

        foreach ($node['columns'] ?? [] as $column) {
            $name = $this->sanitizeIdentifier((string) ($column['name'] ?? ''));

            if ($name === '' || isset($seen[$name])) {
                continue;
            }

            $seen[$name] = true;
            $type = $this->sanitizeType((string) ($column['type'] ?? ''));
            $definitions[] = "`{$name}` {$type} NULL";

            if (str_ends_with($name, '_id')) {
                $indexes[] = "KEY `idx_{$table}_{$name}` (`{$name}`)";
            }
        }

        $definitions[] = 'PRIMARY KEY (`id`)';

        $body = implode(",\n  ", array_merge($definitions, $indexes));

        return "CREATE TABLE `{$table}` (\n  {$body}\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci";
    }

    /**
     * Adds a real constraint when the child table has a matching `<parent>_id` column.
     */
    private function addForeignKey(PDO $pdo, array $edge, array $tablesByNode): void
    {
        $parent = $tablesByNode[(string) ($edge['source'] ?? '')] ?? null;
        $child = $tablesByNode[(string) ($edge['target'] ?? '')] ?? null;

        if ($parent === null || $child === null || $parent === $child) {
            return;
        }

        $singular = rtrim($parent, 's');

        foreach (array_unique([$singular.'_id', $parent.'_id']) as $candidate) {
            try {
                $pdo->exec(
                    "ALTER TABLE `{$child}` ADD CONSTRAINT `fk_{$child}_{$candidate}` ".
                    "FOREIGN KEY (`{$candidate}`) REFERENCES `{$parent}` (`id`) ON DELETE RESTRICT"
                );

                return;
            } catch (PDOException $exception) {
                // Missing column, or a type mismatch (e.g. INT vs BIGINT): keep the table, drop the constraint.
                Log::debug('Sandbox FK skipped', [
                    'child' => $child,
                    'parent' => $parent,
                    'column' => $candidate,
                    'reason' => $exception->getMessage(),
                ]);
            }
        }
    }

    private function sanitizeIdentifier(string $value): string
    {
        $identifier = preg_replace('/[^A-Za-z0-9_]/', '_', trim($value)) ?? '';
        $identifier = substr(trim($identifier, '_'), 0, 48);

        if ($identifier === '') {
            return '';
        }

        if (preg_match('/^\d/', $identifier) === 1) {
            $identifier = 't_'.$identifier;
        }

        return strtolower($identifier);
    }

    private function sanitizeType(string $value): string
    {
        $type = trim($value);

        if (preg_match(self::TYPE_PATTERN, $type) === 1) {
            return strtoupper(preg_replace('/\s+/', '', $type) ?? $type);
        }

        return 'VARCHAR(255)';
    }

    private function assertSchemaName(string $schema): void
    {
        if (preg_match('/^'.self::PREFIX.'\d+_\d+$/', $schema) !== 1) {
            throw new RuntimeException("Refusing to touch unexpected schema: {$schema}");
        }
    }
}
