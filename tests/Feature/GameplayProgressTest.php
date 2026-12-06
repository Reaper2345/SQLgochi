<?php

namespace Tests\Feature;

use App\Models\Achievement;
use App\Models\Order;
use App\Models\User;
use App\Services\AchievementService;
use App\Services\DailyBonusService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class GameplayProgressTest extends TestCase
{
    use DatabaseTransactions;

    private function user(float $balance = 0): User
    {
        $user = User::create([
            'name' => 'Progress '.uniqid(),
            'email' => 'progress.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
            'balance' => $balance,
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    public function test_first_order_achievement_pays_once(): void
    {
        Achievement::updateOrCreate(['key' => 'first_order'], [
            'key' => 'first_order',
            'title' => 'Первый заказ',
            'description' => 'Сдайте первый заказ.',
            'icon' => '✓',
            'reward' => 300,
            'sort_order' => 1,
        ]);

        $user = $this->user();

        Order::create([
            'user_id' => $user->id,
            'title' => 'Тестовый завершённый заказ',
            'description' => 'Проверка достижения.',
            'reward' => 100,
            'target_schema' => ['tables' => []],
            'trap_blocks' => [],
            'status' => 'completed',
            'difficulty' => 'easy',
        ]);

        $service = app(AchievementService::class);
        $unlocked = $service->sync($user);

        $this->assertCount(1, $unlocked);
        $this->assertSame('Первый заказ', $unlocked[0]['title']);
        $this->assertSame(300.0, (float) $user->fresh()->balance);

        $this->assertSame([], $service->sync($user->fresh()));
        $this->assertSame(300.0, (float) $user->fresh()->balance);
    }

    public function test_daily_bonus_respects_streak_and_once_per_day(): void
    {
        $service = app(DailyBonusService::class);
        $user = $this->user();

        $first = $service->claim($user);
        $this->assertNotNull($first);
        $this->assertSame(1, $first['streak']);
        $this->assertSame((float) config('economy.daily_bonus_base'), $first['amount']);
        $this->assertNull($service->claim($user->fresh()));

        $user->forceFill([
            'last_daily_at' => now()->subDay()->toDateString(),
            'daily_streak' => 1,
        ])->save();

        $second = $service->claim($user->fresh());
        $this->assertNotNull($second);
        $this->assertSame(2, $second['streak']);
        $this->assertSame((float) config('economy.daily_bonus_base') * 2, $second['amount']);
    }

    public function test_being_rich_unlocks_achievement(): void
    {
        Achievement::updateOrCreate(['key' => 'rich_architect'], [
            'key' => 'rich_architect',
            'title' => 'Богатый архитектор',
            'description' => 'Накопите 50 000 юаней.',
            'icon' => '¥',
            'reward' => 0,
            'sort_order' => 1,
        ]);

        $poor = $this->user(100);
        $this->assertSame([], app(AchievementService::class)->sync($poor));

        $rich = $this->user(60000);
        $this->assertCount(1, app(AchievementService::class)->sync($rich));
    }
}
