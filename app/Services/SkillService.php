<?php

namespace App\Services;

use App\Models\User;
use App\Models\UserSkill;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class SkillService
{
    /**
     * Все навыки с уровнями и следующей ценой.
     *
     * @return Collection<int, array<string, mixed>>
     */
    public function board(User $user): Collection
    {
        $levels = $this->levels($user);

        return collect(config('economy.skills', []))
            ->map(fn (array $definition, string $key): array => [
                'key' => $key,
                'title' => $definition['title'] ?? $key,
                'description' => $definition['description'] ?? '',
                'level' => $levels[$key] ?? 0,
                'max' => (int) ($definition['max'] ?? 1),
                'next_cost' => $this->nextCost($user, $key),
            ])
            ->values();
    }

    /**
     * @return array<string, int>
     */
    public function levels(User $user): array
    {
        return UserSkill::where('user_id', $user->id)
            ->pluck('level', 'skill_key')
            ->map(fn ($level): int => (int) $level)
            ->all();
    }

    /**
     * Суммарный эффект: проценты как доля (0.06) или целое (pity).
     */
    public function effect(User $user, string $key): float
    {
        $definition = config("economy.skills.{$key}");

        if (! is_array($definition)) {
            return 0.0;
        }

        $level = $this->levels($user)[$key] ?? 0;

        return round($level * (float) ($definition['per_level'] ?? 0), 4);
    }

    public function nextCost(User $user, string $key): ?int
    {
        $definition = config("economy.skills.{$key}");
        $level = $this->levels($user)[$key] ?? 0;
        $max = (int) ($definition['max'] ?? 0);

        if (! is_array($definition) || $level >= $max) {
            return null;
        }

        return (int) ($definition['costs'][$level] ?? 0);
    }

    public function upgrade(User $user, string $key): string
    {
        $definition = config("economy.skills.{$key}");

        if (! is_array($definition)) {
            throw new \RuntimeException('Неизвестный навык.');
        }

        return DB::transaction(function () use ($user, $key, $definition): string {
            $locked = User::query()->lockForUpdate()->findOrFail($user->id);
            $row = \App\Models\UserSkill::query()
                ->where('user_id', $locked->id)
                ->where('skill_key', $key)
                ->lockForUpdate()
                ->first();

            $level = (int) ($row?->level ?? 0);
            $max = (int) ($definition['max'] ?? 0);

            if ($level >= $max) {
                throw new \RuntimeException('Этот навык уже прокачан до максимума.');
            }

            $cost = (int) ($definition['costs'][$level] ?? 0);

            if ((float) $locked->balance < $cost) {
                throw new \RuntimeException('Недостаточно ¥ для улучшения навыка.');
            }

            $locked->decrement('balance', $cost);

            \App\Models\UserSkill::updateOrCreate(
                ['user_id' => $locked->id, 'skill_key' => $key],
                ['level' => $level + 1],
            );

            return $definition['title'] ?? $key;
        });
    }
}
