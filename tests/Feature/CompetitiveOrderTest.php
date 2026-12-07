<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\OrderAttempt;
use App\Models\User;
use App\Services\CompetitiveOrderService;
use App\Services\SandboxService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class CompetitiveOrderTest extends TestCase
{
    use DatabaseTransactions;

    private function user(): User
    {
        $user = User::create([
            'name' => 'Competitive '.uniqid(),
            'email' => 'competitive.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
            'balance' => 1000,
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    private function competitiveOrder(array $overrides = []): Order
    {
        return Order::create(array_merge([
            'title' => 'Срочный тест '.uniqid(),
            'description' => 'Первый сдавший получает награду.',
            'reward' => 1000,
            'target_schema' => ['tables' => []],
            'trap_blocks' => [],
            'status' => 'pending',
            'difficulty' => 'easy',
            'is_competitive' => true,
            'spawned_at' => now(),
            'expires_at' => now()->addMinutes(30),
        ], $overrides));
    }

    private function attempt(Order $order, User $user): OrderAttempt
    {
        return OrderAttempt::create([
            'order_id' => $order->id,
            'user_id' => $user->id,
            'user_schema' => ['nodes' => [], 'edges' => []],
            'sandbox_schema' => 'sandbox_user_'.$user->id.'_'.$order->id,
            'status' => 'active',
        ]);
    }

    public function test_only_the_first_completed_attempt_gets_paid(): void
    {
        $first = $this->user();
        $second = $this->user();
        $order = $this->competitiveOrder();

        $this->attempt($order, $first);
        $this->attempt($order, $second);

        $this->actingAs($first)
            ->post("/orders/{$order->id}/complete")
            ->assertRedirect(route('orders.index'));

        $this->assertSame(2000.0, (float) $first->fresh()->balance);
        $this->assertSame(1000.0, (float) $second->fresh()->balance);
        $this->assertSame('completed', $order->fresh()->status);
        $this->assertSame($first->id, $order->fresh()->user_id);

        $this->actingAs($second)
            ->post("/orders/{$order->id}/complete")
            ->assertSessionHas('error');

        $this->assertSame(1000.0, (float) $second->fresh()->balance);
        $this->assertSame('lost', OrderAttempt::where('order_id', $order->id)->where('user_id', $second->id)->value('status'));
    }

    public function test_competitive_save_requires_a_fresh_sandbox_attempt(): void
    {
        $user = $this->user();
        $order = $this->competitiveOrder();

        $this->actingAs($user)
            ->post("/orders/{$order->id}/complete")
            ->assertSessionHas('error');

        $this->assertSame(1000.0, (float) $user->fresh()->balance);
    }

    public function test_saving_a_schema_creates_an_isolated_attempt_without_claiming_the_order(): void
    {
        $user = $this->user();
        $order = $this->competitiveOrder([
            'target_schema' => [
                'tables' => [
                    [
                        'name' => 'items',
                        'columns' => [
                            ['name' => 'id', 'type' => 'bigint'],
                            ['name' => 'title', 'type' => 'varchar(255)'],
                        ],
                    ],
                    [
                        'name' => 'orders',
                        'columns' => [
                            ['name' => 'id', 'type' => 'bigint'],
                            ['name' => 'item_id', 'type' => 'bigint'],
                        ],
                    ],
                ],
            ],
        ]);

        $this->mock(SandboxService::class, function ($mock): void {
            $mock->shouldReceive('provision')->once()->andReturn('sandbox_user_999_999');
            $mock->shouldReceive('drop')->zeroOrMoreTimes();
        });

        $this->actingAs($user)
            ->post("/orders/{$order->id}/save", [
                'schema' => [
                    'nodes' => [
                        [
                            'id' => 'node-items',
                            'table' => 'items',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint'],
                                ['name' => 'title', 'type' => 'varchar(255)'],
                            ],
                        ],
                        [
                            'id' => 'node-orders',
                            'table' => 'orders',
                            'columns' => [
                                ['name' => 'id', 'type' => 'bigint'],
                                ['name' => 'item_id', 'type' => 'bigint'],
                            ],
                        ],
                    ],
                    'edges' => [[
                        'id' => 'edge-items-orders',
                        'source' => 'node-items',
                        'target' => 'node-orders',
                        'relation' => '1:N',
                    ]],
                ],
            ])
            ->assertRedirect(route('orders.terminal', $order));

        $this->assertNull($order->fresh()->user_id);
        $this->assertSame('pending', $order->fresh()->status);
        $this->assertDatabaseHas('order_attempts', [
            'order_id' => $order->id,
            'user_id' => $user->id,
            'status' => 'active',
            'sandbox_schema' => 'sandbox_user_999_999',
        ]);
    }

    public function test_spawn_honours_daily_quota_and_active_limit(): void
    {
        config([
            'economy.competitive_orders.enabled' => true,
            'economy.competitive_orders.daily_quota' => 1,
            'economy.competitive_orders.chance_percent' => 100,
            'economy.competitive_orders.active_limit' => 1,
            'economy.competitive_orders.lifetime_minutes' => 10,
            'economy.competitive_orders.reward_multiplier' => 0.5,
            'economy.competitive_orders.min_reward' => 100,
        ]);

        $template = Order::create([
            'title' => 'Шаблон '.uniqid(),
            'description' => 'Шаблон для срочного заказа.',
            'reward' => 1000,
            'target_schema' => ['tables' => [['name' => 'items', 'columns' => [['name' => 'id', 'type' => 'bigint']]]]],
            'trap_blocks' => [],
            'status' => 'pending',
            'difficulty' => 'easy',
        ]);

        Order::query()
            ->where('is_competitive', false)
            ->whereKeyNot($template->id)
            ->delete();

        $service = app(CompetitiveOrderService::class);
        $spawned = $service->spawn();

        $this->assertNotNull($spawned);
        $this->assertTrue((bool) $spawned->is_competitive);
        $this->assertSame(500.0, (float) $spawned->reward);
        $this->assertSame($template->id, $spawned->source_order_id);

        $this->assertNull($service->spawn());
    }

    public function test_expired_competitive_order_is_closed_and_attempts_are_cleaned(): void
    {
        $user = $this->user();
        $order = $this->competitiveOrder(['expires_at' => now()->subMinute()]);
        $attempt = $this->attempt($order, $user);

        $closed = app(CompetitiveOrderService::class)->expireOpen();

        $this->assertSame(1, $closed);
        $this->assertSame('failed', $order->fresh()->status);
        $this->assertSame('lost', $attempt->fresh()->status);
        $this->assertNull($attempt->fresh()->sandbox_schema);
    }
}
