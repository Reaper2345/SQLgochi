<?php

namespace App\Services;

use App\Models\Achievement;
use App\Models\AuctionLot;
use App\Models\User;
use App\Models\UserAchievement;
use App\Models\WheelSpin;
use Illuminate\Support\Collection;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;

class AchievementService
{
    /**
     * Проверяет все достижения пользователя и выдаёт новые.
     *
     * @return array<int, array{title: string, reward: float}>
     */
    public function sync(User $user): array
    {
        $definitions = Achievement::orderBy('sort_order')->get();

        if ($definitions->isEmpty()) {
            return [];
        }

        $owned = UserAchievement::where('user_id', $user->id)->pluck('achievement_id')->all();
        $unlocked = [];

        foreach ($definitions as $achievement) {
            if (in_array($achievement->id, $owned, true)) {
                continue;
            }

            if (! $this->qualifies($user, $achievement->key)) {
                continue;
            }

            try {
                DB::transaction(function () use ($user, $achievement, &$unlocked): void {
                    UserAchievement::create([
                        'user_id' => $user->id,
                        'achievement_id' => $achievement->id,
                        'unlocked_at' => now(),
                    ]);

                    $reward = (float) $achievement->reward;

                    if ($reward > 0) {
                        $user->increment('balance', $reward);
                    }

                    $unlocked[] = ['title' => $achievement->title, 'reward' => $reward];
                });
            } catch (QueryException) {
                // Параллельный запрос уже выдал это достижение — не платим дважды.
                continue;
            }
        }

        return $unlocked;
    }

    /**
     * @return Collection<int, array<string, mixed>>
     */
    public function board(User $user): Collection
    {
        $owned = UserAchievement::where('user_id', $user->id)->pluck('unlocked_at', 'achievement_id');

        return Achievement::orderBy('sort_order')->get()->map(function (Achievement $achievement) use ($user, $owned): array {
            [$current, $target] = $this->progress($user, $achievement->key);

            return [
                'key' => $achievement->key,
                'title' => $achievement->title,
                'description' => $achievement->description,
                'icon' => $achievement->icon,
                'reward' => (float) $achievement->reward,
                'unlocked' => $owned->has($achievement->id),
                'unlocked_at' => $owned->get($achievement->id)?->toIso8601String(),
                'progress' => [
                    'current' => (int) min($current, $target),
                    'target' => (int) $target,
                    'percent' => $target > 0 ? min(100, (int) round($current / $target * 100)) : 0,
                ],
            ];
        });
    }

    private function qualifies(User $user, string $key): bool
    {
        [$current, $target] = $this->progress($user, $key);

        return $target > 0 && $current >= $target;
    }

    /**
     * @return array{0: float, 1: float}
     */
    private function progress(User $user, string $key): array
    {
        $completedOrders = (float) $user->orders()->where('status', 'completed')->count();

        return match ($key) {
            'first_order' => [$completedOrders, 1],
            'five_orders' => [$completedOrders, 5],
            'ten_orders' => [$completedOrders, 10],
            'legendary_pet' => [
                (float) ($user->pets()
                    ->whereHas('species', fn ($query) => $query->where('rarity', 'legendary'))
                    ->exists() ? 1 : 0),
                1,
            ],
            'rich_architect' => [(float) $user->balance, 50000],
            'wheel_regular' => [(float) WheelSpin::where('user_id', $user->id)->count(), 10],
            'streak_seven' => [(float) $user->daily_streak, 7],
            'first_sale' => [
                (float) AuctionLot::where('seller_id', $user->id)->where('status', 'sold')->count(),
                1,
            ],
            'collector_five' => [(float) $user->skins()->count(), 5],
            default => [0, 0],
        };
    }
}
