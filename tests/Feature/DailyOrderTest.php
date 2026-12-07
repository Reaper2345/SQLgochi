<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use App\Services\DailyOrderService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class DailyOrderTest extends TestCase
{
    use DatabaseTransactions;

    private function user(float $balance = 0): User
    {
        $user = User::create([
            'name' => 'Daily '.uniqid(),
            'email' => 'daily.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
            'balance' => $balance,
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    private function order(User $user, string $status = 'pending', float $reward = 1000): Order
    {
        return Order::create([
            'user_id' => $user->id,
            'title' => 'Заказ дня '.uniqid(),
            'description' => 'Проверка заказа дня.',
            'reward' => $reward,
            'target_schema' => ['tables' => []],
            'trap_blocks' => [],
            'status' => $status,
            'difficulty' => 'easy',
        ]);
    }

    public function test_daily_order_is_stable_within_the_day(): void
    {
        $user = $this->user();
        $this->order($user);
        $this->order($user, 'in_progress');

        $service = app(DailyOrderService::class);
        $first = $service->current();
        $second = $service->current();

        $this->assertNotNull($first);
        $this->assertSame($first->id, $second->id);
        $this->assertTrue($service->isDaily($first));
    }

    public function test_completing_the_daily_order_pays_the_bonus(): void
    {
        // Оставляем только один активный заказ, чтобы он гарантированно стал заказом дня.
        Order::query()
            ->whereIn('status', ['pending', 'in_progress', 'ready_for_queries'])
            ->update(['status' => 'failed']);

        $user = $this->user();
        $order = $this->order($user, 'ready_for_queries', 1000);

        $service = app(DailyOrderService::class);
        $this->assertTrue($service->isDaily($order), 'Единственный активный заказ должен стать заказом дня.');

        $expectedBonus = (float) config('economy.daily_order_bonus_percent');
        $this->assertSame(1000.0 * $expectedBonus / 100, $service->bonusFor($order));

        $this->actingAs($user)
            ->post("/orders/{$order->id}/complete")
            ->assertRedirect(route('dashboard'));

        $taskReward = (float) config('economy.daily_tasks.order.reward', 0);

        $this->assertSame(1000.0 + 1000.0 * $expectedBonus / 100 + $taskReward, (float) $user->fresh()->balance);
        $this->assertSame('completed', $order->fresh()->status);
    }
}
