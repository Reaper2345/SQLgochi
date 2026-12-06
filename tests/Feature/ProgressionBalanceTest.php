<?php

namespace Tests\Feature;

use App\Models\Achievement;
use App\Models\Order;
use App\Models\PetSkin;
use App\Models\User;
use App\Models\WheelPrize;
use App\Services\AchievementService;
use App\Services\DailyTaskService;
use App\Services\SkinWheelService;
use App\Services\WheelService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ProgressionBalanceTest extends TestCase
{
    use DatabaseTransactions;

    private function user(float $balance = 5000): User
    {
        $user = User::create([
            'name' => 'Balance '.uniqid(),
            'email' => 'balance.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
            'balance' => $balance,
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    public function test_daily_task_pays_once_per_day(): void
    {
        $user = $this->user(0);
        $service = app(DailyTaskService::class);

        $this->assertSame(40.0, $service->complete($user, 'feed'));
        $this->assertNull($service->complete($user, 'feed'), 'Повторная задача не должна платить.');
        $this->assertNull($service->complete($user, 'unknown_task'));

        $this->assertSame(40.0, (float) $user->fresh()->balance);

        $board = $service->board($user->fresh());
        $this->assertCount(3, $board);
        $this->assertTrue($board->firstWhere('key', 'feed')['done']);
        $this->assertFalse($board->firstWhere('key', 'order')['done']);
    }

    public function test_main_wheel_pity_guarantees_a_pet(): void
    {
        $user = $this->user(10000);
        $threshold = (int) config('economy.wheel_pity.main', 12);
        $user->forceFill(['wheel_pity' => $threshold - 1])->save();

        $result = app(WheelService::class)->spin($user->fresh());

        $this->assertSame('pet', $result['prize']['type']);
        $this->assertSame(0, (int) $user->fresh()->wheel_pity);
    }

    public function test_skin_wheel_pity_guarantees_the_rarest_skin(): void
    {
        $user = $this->user(10000);
        $threshold = (int) config('economy.wheel_pity.skins', 10);
        $user->forceFill(['skins_wheel_pity' => $threshold - 1])->save();

        $result = app(SkinWheelService::class)->spin($user->fresh());

        $rarities = WheelPrize::where('wheel_slug', 'skins')
            ->pluck('prize_id')
            ->map(fn ($id) => PetSkin::find($id)?->rarity ?? 'common')
            ->all();

        $rank = ['common' => 0, 'rare' => 1, 'epic' => 2, 'legendary' => 3];
        $best = max(array_map(fn (string $rarity): int => $rank[$rarity] ?? 0, $rarities));

        $this->assertSame($best, $rank[$result['skin']->rarity] ?? 0);
        $this->assertSame(0, (int) $user->fresh()->skins_wheel_pity);
    }

    public function test_achievement_board_shows_progress(): void
    {
        Achievement::updateOrCreate(['key' => 'five_orders'], [
            'key' => 'five_orders',
            'title' => 'Пять заказов',
            'description' => 'Сдайте пять заказов.',
            'icon' => '★',
            'reward' => 700,
            'sort_order' => 2,
        ]);

        $user = $this->user();

        foreach (range(1, 2) as $index) {
            Order::create([
                'user_id' => $user->id,
                'title' => 'Заказ '.$index,
                'description' => 'Проверка прогресса.',
                'reward' => 500,
                'target_schema' => ['tables' => []],
                'trap_blocks' => [],
                'status' => 'completed',
                'difficulty' => 'easy',
            ]);
        }

        $service = app(AchievementService::class);
        $row = $service->board($user)->firstWhere('key', 'five_orders');

        $this->assertFalse($row['unlocked']);
        $this->assertSame(2, $row['progress']['current']);
        $this->assertSame(5, $row['progress']['target']);
        $this->assertSame(40, $row['progress']['percent']);

        foreach (range(3, 5) as $index) {
            Order::create([
                'user_id' => $user->id,
                'title' => 'Заказ '.$index,
                'description' => 'Проверка прогресса.',
                'reward' => 500,
                'target_schema' => ['tables' => []],
                'trap_blocks' => [],
                'status' => 'completed',
                'difficulty' => 'easy',
            ]);
        }

        $unlocked = $service->sync($user);
        $titles = array_column($unlocked, 'title');
        $this->assertContains('Пять заказов', $titles);
    }
}
