<?php

namespace App\Console\Commands;

use App\Models\Order;
use App\Services\SandboxService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class ReleaseStaleOrders extends Command
{
    protected $signature = 'orders:release-stale {--days=3 : Сколько дней держать заказ за игроком}';

    protected $description = 'Освобождает заказы, которые игрок взял, но давно не трогал';

    public function handle(SandboxService $sandbox): int
    {
        $days = max(1, (int) $this->option('days'));
        $cutoff = now()->subDays($days);

        $stale = Order::query()
            ->whereNotNull('user_id')
            ->whereIn('status', ['pending', 'in_progress', 'ready_for_queries'])
            ->where('updated_at', '<', $cutoff)
            ->get();

        foreach ($stale as $order) {
            if (is_string($order->sandbox_schema) && $order->sandbox_schema !== '') {
                try {
                    $sandbox->drop($order->sandbox_schema);
                } catch (\Throwable $exception) {
                    Log::warning('Stale sandbox cleanup failed', [
                        'schema' => $order->sandbox_schema,
                        'reason' => $exception->getMessage(),
                    ]);
                }
            }

            $order->forceFill([
                'user_id' => null,
                'user_schema' => null,
                'sandbox_schema' => null,
                'status' => 'pending',
            ])->save();
        }

        $this->info("Освобождено заказов: {$stale->count()}.");

        return self::SUCCESS;
    }
}
