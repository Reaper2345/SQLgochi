<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use App\Models\UserSkill;
use App\Services\SkillService;
use App\Services\WheelService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SkillsTest extends TestCase
{
    use DatabaseTransactions;

    private function user(float $balance = 20000): User
    {
        $user = User::create([
            'name' => 'Skills '.uniqid(),
            'email' => 'skills.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
            'balance' => $balance,
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    public function test_upgrade_charges_and_caps(): void
    {
        $user = $this->user();
        $service = app(SkillService::class);

        $service->upgrade($user, 'xp_boost');
        $this->assertSame(20000.0 - (float) config('economy.skills.xp_boost.costs.0'), (float) $user->fresh()->balance);
        $this->assertSame(1, UserSkill::where('user_id', $user->id)->where('skill_key', 'xp_boost')->value('level'));

        $service->upgrade($user, 'xp_boost');
        $service->upgrade($user, 'xp_boost');

        $this->expectException(\RuntimeException::class);
        $service->upgrade($user->fresh(), 'xp_boost');
    }

    public function test_wheel_discount_and_pity_boost_apply(): void
    {
        $user = $this->user();
        UserSkill::create(['user_id' => $user->id, 'skill_key' => 'wheel_discount', 'level' => 2]);
        UserSkill::create(['user_id' => $user->id, 'skill_key' => 'pity_boost', 'level' => 2]);

        $wheel = app(WheelService::class);

        $this->assertSame((int) floor(config('wheel.cost') * 0.9), $wheel->costFor($user));
        $this->assertSame(2.0, app(SkillService::class)->effect($user, 'pity_boost'));
    }

    public function test_reward_boost_increases_order_payout(): void
    {
        $user = $this->user();
        UserSkill::create(['user_id' => $user->id, 'skill_key' => 'reward_boost', 'level' => 2]);

        $order = Order::create([
            'user_id' => $user->id,
            'title' => 'Навык-заказ '.uniqid(),
            'description' => 'Проверка бонуса.',
            'reward' => 1000,
            'target_schema' => ['tables' => []],
            'trap_blocks' => [],
            'status' => 'ready_for_queries',
            'difficulty' => 'easy',
        ]);

        $before = (float) $user->fresh()->balance;

        $this->actingAs($user)->post("/orders/{$order->id}/complete");

        $expected = round(1000 * 1.06, 2) + (float) config('economy.daily_tasks.order.reward', 0);
        $this->assertSame($before + $expected, (float) $user->fresh()->balance);
    }
}
