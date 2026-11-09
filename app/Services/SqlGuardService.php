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
