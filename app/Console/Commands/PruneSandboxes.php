<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Services\SandboxService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class PruneSandboxes extends Command
{
    protected $signature = 'sandbox:prune {--dry-run : Только показать, что будет удалено}';

    protected $description = 'Удаляет осиротевшие MySQL-схемы песочниц (sandbox_user_*), на которые не ссылается ни один заказ';

    public function handle(SandboxService $sandbox): int
    {
        $schemas = DB::table('information_schema.schemata')
            ->where('schema_name', 'like', 'sandbox_user_%')
            ->pluck('schema_name');

        $used = DB::table('orders')
            ->whereNotNull('sandbox_schema')
            ->pluck('sandbox_schema')
            ->merge(
                DB::table('order_attempts')
                    ->whereNotNull('sandbox_schema')
                    ->pluck('sandbox_schema'),
            )
            ->filter()
            ->unique()
            ->values()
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

            try {
                // Use the least-privilege sandbox connection and its strict
                // sandbox_user_* name guard instead of the application DB user.
                $sandbox->drop($schema);
                $this->line("Удалена: {$schema}");
            } catch (\Throwable $exception) {
                Log::warning('Sandbox prune failed', [
                    'schema' => $schema,
                    'reason' => $exception->getMessage(),
                ]);
                $this->warn("Не удалось удалить {$schema}: {$exception->getMessage()}");
            }
        }

        $this->info('Готово: '.count($orphans).' схема(и).');

        return self::SUCCESS;
    }
}
