<?php

namespace App\Services;

/**
 * Minimal allow-list gate in front of the sandbox PDO connection.
 *
 * Rules: one statement only, must start with SELECT / INSERT / UPDATE, and no
 * structure-changing or file-touching keywords anywhere in the statement.
 */
class SqlGuardService
{
    public const BLOCKED_MESSAGE = 'Запрос запрещен системой безопасности';

    private const ALLOWED_LEADING = ['SELECT', 'INSERT', 'UPDATE'];

    private const BLOCKED_KEYWORDS = [
        'DROP',
        'TRUNCATE',
        'ALTER',
        'DELETE',
        'CREATE',
        'RENAME',
        'GRANT',
        'REVOKE',
        'OUTFILE',
        'DUMPFILE',
        'LOAD_FILE',
        'LOAD',
        'INFILE',
        'SHUTDOWN',
        'KILL',
        'PROCEDURE',
        'TRIGGER',
        'EVENT',
        'SLEEP',
        'BENCHMARK',
        'GET_LOCK',
        'RELEASE_LOCK',
        'MASTER_POS_WAIT',
    ];

    private const BLOCKED_SCHEMAS = [
        'mysql',
        'information_schema',
        'performance_schema',
        'sys',
        'sqlgochi',
    ];

    /**
     * Returns an error message when the statement must not run, null when it may.
     */
    public function check(string $sql): ?string
    {
        $sql = trim($sql);

        if ($sql === '') {
            return 'Пустой запрос.';
        }

        // MySQL executable comments (`/*! ... */`) are executed by the server,
        // so stripping them for keyword checks would create a bypass.
        if (preg_match('/\/\*!/', $sql) === 1) {
            return self::BLOCKED_MESSAGE;
        }

        $stripped = $this->stripComments($sql);

        if ($stripped === '') {
            return 'Пустой запрос.';
        }

        // Allow one trailing semicolon, refuse stacked statements.
        $body = rtrim($stripped, " \t\n\r;");

        if ($body === '') {
            return 'Пустой запрос.';
        }

        if (str_contains($body, ';')) {
            return self::BLOCKED_MESSAGE;
        }

        $leading = strtoupper((string) preg_replace('/^[(\s]+/', '', $body));
        $firstWord = strtok($leading, " \t\n\r(");

        if ($firstWord === false || ! in_array($firstWord, self::ALLOWED_LEADING, true)) {
            return self::BLOCKED_MESSAGE;
        }

        foreach (self::BLOCKED_KEYWORDS as $keyword) {
            if (preg_match('/\b'.$keyword.'\b/i', $body) === 1) {
                return self::BLOCKED_MESSAGE;
            }
        }

        // Нельзя читать соседние схемы (app DB, mysql.*) и чужие песочницы.
        $schemas = self::BLOCKED_SCHEMAS;
        $appDatabase = (string) config('database.connections.mysql.database', '');

        if ($appDatabase !== '') {
            $schemas[] = $appDatabase;
        }

        foreach (array_unique($schemas) as $schema) {
            if (preg_match('/(`|\b)'.preg_quote($schema, '/').'`?\s*\./i', $body) === 1) {
                return self::BLOCKED_MESSAGE;
            }
        }

        if (preg_match('/\bsandbox_user_\d+_\d+\b/i', $body) === 1) {
            return self::BLOCKED_MESSAGE;
        }

        return null;
    }

    private function stripComments(string $sql): string
    {
        $sql = preg_replace('/\/\*.*?\*\//s', ' ', $sql) ?? $sql;
        $sql = preg_replace('/(^|\s)--[^\n]*/', ' ', $sql) ?? $sql;
        $sql = preg_replace('/(^|\s)#[^\n]*/', ' ', $sql) ?? $sql;

        return trim($sql);
    }
}
