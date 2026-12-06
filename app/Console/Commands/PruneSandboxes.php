<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class PruneSandboxes extends Command
{
    protected $signature = 'sandbox:prune {--dry-run : Только показать, что будет удалено}';

    protected $description = 'Удаляет осиротевшие MySQL-схемы песочниц (sandbox_user_*), на которые не ссылается ни один заказ';

    public function handle(): int
    {
        $schemas = DB::table('information_schema.schemata')
            ->where('schema_name', 'like', 'sandbox_user_%')
            ->pluck('schema_name');

        $used = DB::table('orders')
            ->whereNotNull('sandbox_schema')
            ->pluck('sandbox_schema')
            ->filter()
            ->all();

        $orphans = $schemas->reject(fn (string $schema): bool => in_array($schema, $used, true));

        if ($orphans->isEmpty()) {
            $this->info('Осиротевших песочниц нет.');

            return self::SUCCESS;
        }

        foreach ($orphans as $schema) {
            if ($this->option('dry-run')) {
                $this->line("Будет удалена: {$schema}");

                continue;
            }

            DB::statement('DROP DATABASE IF EXISTS `'.str_replace('`', '', $schema).'`');
            $this->line("Удалена: {$schema}");
        }

        $this->info('Готово: '.count($orphans).' схема(и).');

        return self::SUCCESS;
    }
}
