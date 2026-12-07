<?php

namespace App\Console\Commands;

use App\Services\CompetitiveOrderService;
use Illuminate\Console\Command;

class SpawnCompetitiveOrder extends Command
{
    protected $signature = 'orders:spawn-competitive';

    protected $description = 'Randomly publishes a limited-time order that pays only the first player to complete it';

    public function handle(CompetitiveOrderService $orders): int
    {
        $spawned = $orders->spawn();

        if ($spawned === null) {
            return self::SUCCESS;
        }

        $this->info("Опубликован срочный заказ #{$spawned->id}: {$spawned->title}");

        return self::SUCCESS;
    }
}
