<?php

namespace App\Services;

use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class DailyBonusService
{
    /**
     * Начисляет ежедневный бонус, если сегодня ещё не забирали.
     *
     * @return array{amount: float, streak: int}|null
     */
    public function claim(User $user): ?array
    {
        return DB::transaction(function () use ($user): ?array {
            $locked = User::query()->lockForUpdate()->find($user->id);

            if ($locked === null) {
                return null;
            }

            $today = Carbon::today();
            $last = $locked->last_daily_at ? Carbon::parse($locked->last_daily_at)->startOfDay() : null;

            if ($last !== null && $last->isSameDay($today)) {
                return null;
            }

            $streak = 1;

            if ($last !== null && $last->isSameDay($today->copy()->subDay())) {
                $streak = (int) $locked->daily_streak + 1;
            }

            $cap = (int) config('economy.daily_bonus_cap', 5);
            $base = (int) config('economy.daily_bonus_base', 60);
            $amount = $base * min($streak, $cap);

            $locked->forceFill([
                'daily_streak' => $streak,
                'last_daily_at' => $today->toDateString(),
            ])->save();

            $locked->increment('balance', $amount);

            return ['amount' => (float) $amount, 'streak' => $streak];
        });
    }
}
