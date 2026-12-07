<?php

namespace App\Services;

use App\Models\Order;

class DailyOrderService
{
    /**
     * Заказ дня выбирается детерминированно из активных заказов:
     * один и тот же в течение суток, новый — на следующий день.
     */
    public function current(): ?Order
    {
        $ids = Order::query()
            ->where('is_competitive', false)
            ->whereIn('status', ['pending', 'in_progress', 'ready_for_queries'])
            ->orderBy('id')
            ->pluck('id')
            ->all();

        if ($ids === []) {
            return null;
        }

        $index = abs(crc32(now()->toDateString())) % count($ids);

        return Order::query()->with('user:id,name')->find($ids[$index]);
    }

    public function isDaily(?Order $order): bool
    {
        if ($order === null) {
            return false;
        }

        return $this->current()?->id === $order->id;
    }

    public function bonusPercent(): int
    {
        return (int) config('economy.daily_order_bonus_percent', 25);
    }

    public function bonusFor(Order $order): float
    {
        return $this->isDaily($order)
            ? round((float) $order->reward * $this->bonusPercent() / 100, 2)
            : 0.0;
    }
}
