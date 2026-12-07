<?php

namespace App\Services;

use App\Models\Order;
use App\Models\OrderAttempt;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/**
 * Creates and expires limited-time competitive orders.
 *
 * A competitive order is open to every player. Each player gets an isolated
 * attempt (and sandbox); the first completed attempt wins the only payout.
 */
class CompetitiveOrderService
{
    public function __construct(private readonly SandboxService $sandbox) {}

    public function isOpen(Order $order): bool
    {
        return $order->is_competitive
            && $order->status === 'pending'
            && $order->user_id === null
            && $order->expires_at !== null
            && $order->expires_at->isFuture();
    }

    public function attemptFor(User $user, Order $order): ?OrderAttempt
    {
        return OrderAttempt::query()
            ->where('order_id', $order->id)
            ->where('user_id', $user->id)
            ->first();
    }

    /**
     * Tries to spawn one order. The scheduler calls this every minute; the
     * chance and the daily quota are intentionally configurable.
     */
    public function spawn(): ?Order
    {
        $this->expireOpen();

        $config = (array) config('economy.competitive_orders', []);

        if (! (bool) ($config['enabled'] ?? false)) {
            return null;
        }

        $quota = max(0, (int) ($config['daily_quota'] ?? 2));
        $spawnedToday = Order::query()
            ->where('is_competitive', true)
            ->whereDate('spawned_at', now()->toDateString())
            ->count();

        if ($spawnedToday >= $quota) {
            return null;
        }

        $activeLimit = max(1, (int) ($config['active_limit'] ?? 1));
        $active = Order::query()
            ->where('is_competitive', true)
            ->where('status', 'pending')
            ->whereNull('user_id')
            ->where('expires_at', '>', now())
            ->count();

        if ($active >= $activeLimit) {
            return null;
        }

        $chance = max(0, min(100, (int) ($config['chance_percent'] ?? 8)));

        if (random_int(1, 100) > $chance) {
            return null;
        }

        $template = Order::query()
            ->where('is_competitive', false)
            ->where('status', '!=', 'failed')
            ->whereNotNull('target_schema')
            ->inRandomOrder()
            ->first();

        if ($template === null || empty($template->target_schema['tables'] ?? [])) {
            Log::warning('Competitive order spawn skipped: no pending admin order template found.');

            return null;
        }

        $lifetime = max(5, (int) ($config['lifetime_minutes'] ?? 45));
        $multiplier = max(0.0, (float) ($config['reward_multiplier'] ?? 0.5));
        $minReward = max(1, (int) ($config['min_reward'] ?? 400));
        $reward = max($minReward, (int) round((float) $template->reward * $multiplier));

        $order = Order::create([
            'title' => mb_substr('Срочный контракт: '.$template->title, 0, 160),
            'description' => mb_substr(
                "Срочный заказ. Награду получает только первый, кто сдаст схему.\n\n".$template->description,
                0,
                3000,
            ),
            'reward' => $reward,
            'target_schema' => $template->target_schema,
            'trap_blocks' => $template->trap_blocks ?? [],
            'difficulty' => $template->difficulty,
            'status' => 'pending',
            'is_competitive' => true,
            'spawned_at' => now(),
            'expires_at' => now()->addMinutes($lifetime),
            'source_order_id' => $template->id,
        ]);

        try {
            app(NotificationService::class)->broadcast(
                'competitive_order',
                'Срочный заказ',
                "«{$order->title}». Награда ".number_format((float) $order->reward, 0, '.', ' ').' ¥. Первый, кто сдаст схему, получит оплату.',
            );
        } catch (\Throwable $exception) {
            Log::warning('Competitive order notification failed', [
                'order_id' => $order->id,
                'reason' => $exception->getMessage(),
            ]);
        }

        return $order;
    }

    /**
     * Expire every open competitive order whose deadline passed. Expiry is
     * idempotent and also cleans up all per-player sandboxes.
     */
    public function expireOpen(): int
    {
        $expired = Order::query()
            ->where('is_competitive', true)
            ->where('status', 'pending')
            ->whereNotNull('expires_at')
            ->where('expires_at', '<=', now())
            ->get();

        $count = 0;

        foreach ($expired as $order) {
            $sandboxes = [];

            $closed = DB::transaction(function () use ($order, &$sandboxes): bool {
                $locked = Order::query()->lockForUpdate()->find($order->id);

                if ($locked === null || ! $locked->is_competitive || $locked->status !== 'pending') {
                    return false;
                }

                $locked->forceFill(['status' => 'failed'])->save();

                $attempts = OrderAttempt::query()
                    ->where('order_id', $locked->id)
                    ->whereIn('status', ['active', 'completed'])
                    ->get();

                foreach ($attempts as $attempt) {
                    if (is_string($attempt->sandbox_schema) && $attempt->sandbox_schema !== '') {
                        $sandboxes[] = $attempt->sandbox_schema;
                    }

                    $attempt->forceFill([
                        'status' => $attempt->status === 'completed' ? 'completed' : 'lost',
                        'sandbox_schema' => null,
                    ])->save();
                }

                return true;
            });

            if (! $closed) {
                continue;
            }

            $count++;

            foreach (array_unique($sandboxes) as $schema) {
                try {
                    $this->sandbox->drop($schema);
                } catch (\Throwable $exception) {
                    Log::warning('Competitive sandbox cleanup failed', [
                        'schema' => $schema,
                        'reason' => $exception->getMessage(),
                    ]);
                }
            }
        }

        return $count;
    }
}
