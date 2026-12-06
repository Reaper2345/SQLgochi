<?php

namespace App\Services;

use App\Models\DailyTask;
use App\Models\User;
use Illuminate\Support\Collection;

class DailyTaskService
{
    /**
     * Отмечает задачу дня и начисляет награду (один раз за день).
     *
     * @return float|null начисленная сумма или null, если уже выполнено/неизвестно
     */
    public function complete(User $user, string $key): ?float
    {
        $definition = config("economy.daily_tasks.{$key}");

        if (! is_array($definition)) {
            return null;
        }

        $today = now()->toDateString();

        $inserted = DailyTask::query()->insertOrIgnore([
            'user_id' => $user->id,
            'task_date' => $today,
            'task_key' => $key,
            'completed_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        if ($inserted === 0) {
            return null;
        }

        $reward = (float) ($definition['reward'] ?? 0);

        if ($reward > 0) {
            $user->increment('balance', $reward);
        }

        return $reward;
    }

    /**
     * @return Collection<int, array{key: string, label: string, reward: float, done: bool}>
     */
    public function board(User $user): Collection
    {
        $done = DailyTask::where('user_id', $user->id)
            ->whereDate('task_date', now()->toDateString())
            ->pluck('task_key')
            ->all();

        return collect(config('economy.daily_tasks', []))
            ->map(fn (array $definition, string $key): array => [
                'key' => $key,
                'label' => (string) ($definition['label'] ?? $key),
                'reward' => (float) ($definition['reward'] ?? 0),
                'done' => in_array($key, $done, true),
            ])
            ->values();
    }
}
