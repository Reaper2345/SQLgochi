<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class OrderLifecycleTest extends TestCase
{
    use DatabaseTransactions;

    private function user(): User
    {
        $user = User::create([
            'name' => 'Lifecycle '.uniqid(),
            'email' => 'lifecycle.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    private function order(?User $owner, string $status = 'pending'): Order
    {
        return Order::create([
            'user_id' => $owner?->id,
            'title' => 'Lifecycle order '.uniqid(),
            'description' => 'Проверка жизненного цикла.',
            'reward' => 800,
            'target_schema' => ['tables' => []],
            'trap_blocks' => [],
            'status' => $status,
            'difficulty' => 'easy',
        ]);
    }

    public function test_owner_can_abandon_a_claimed_order(): void
    {
        $owner = $this->user();
        $order = $this->order($owner, 'ready_for_queries');
        $order->forceFill(['sandbox_schema' => 'sandbox_user_'.$owner->id.'_'.$order->id])->save();

        $this->actingAs($owner)
            ->post("/orders/{$order->id}/abandon")
            ->assertRedirect('/orders');

        $order->refresh();
        $this->assertNull($order->user_id);
        $this->assertNull($order->sandbox_schema);
        $this->assertSame('pending', $order->status);
    }

    public function test_foreign_user_cannot_abandon_someone_elses_order(): void
    {
        $owner = $this->user();
        $intruder = $this->user();
        $order = $this->order($owner, 'pending');

        $this->actingAs($intruder)
            ->post("/orders/{$order->id}/abandon")
            ->assertForbidden();

        $this->assertSame($owner->id, $order->fresh()->user_id);
    }

    public function test_stale_orders_are_released_by_command(): void
    {
        $owner = $this->user();
        $order = $this->order($owner, 'ready_for_queries');
        $order->forceFill([
            'sandbox_schema' => 'sandbox_user_'.$owner->id.'_'.$order->id,
            'updated_at' => now()->subDays(5),
        ])->save();

        $this->artisan('orders:release-stale --days=3')->assertSuccessful();

        $order->refresh();
        $this->assertNull($order->user_id);
        $this->assertSame('pending', $order->status);
    }
}
