<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminOrderCrudTest extends TestCase
{
    use DatabaseTransactions;

    private function admin(): User
    {
        $user = User::create([
            'name' => 'Admin',
            'email' => 'order.admin.'.uniqid().'@example.com',
            'password' => Hash::make('password'),
            'role' => 'admin',
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    private function payload(): array
    {
        return [
            'title' => 'Тестовый заказ',
            'description' => 'Бриф для проверки CRUD.',
            'reward' => 750,
            'difficulty' => 'easy',
            'target_schema' => json_encode([
                'tables' => [
                    [
                        'name' => 'widgets',
                        'columns' => [
                            ['name' => 'id', 'type' => 'bigint'],
                            ['name' => 'title', 'type' => 'varchar(255)'],
                        ],
                    ],
                ],
            ]),
            'trap_blocks' => json_encode([
                ['id' => 'trap_one', 'type' => 'missing_constraint', 'description' => 'Нужен внешний ключ.'],
            ]),
        ];
    }

    public function test_admin_can_create_update_and_delete_an_order(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)
            ->post('/admin/orders', $this->payload())
            ->assertSessionHasNoErrors();

        $order = Order::where('title', 'Тестовый заказ')->firstOrFail();
        $this->assertSame('pending', $order->status);
        $this->assertSame(1, count($order->trap_blocks));

        $update = $this->payload();
        $update['title'] = 'Обновлённый заказ';
        $update['difficulty'] = 'hard';
        $update['status'] = 'failed';

        $this->actingAs($admin)
            ->put("/admin/orders/{$order->id}", $update)
            ->assertSessionHasNoErrors();

        $order->refresh();
        $this->assertSame('Обновлённый заказ', $order->title);
        $this->assertSame('hard', $order->difficulty);
        $this->assertSame('failed', $order->status);

        $this->actingAs($admin)
            ->delete("/admin/orders/{$order->id}")
            ->assertSessionHasNoErrors();

        $this->assertNull(Order::find($order->id));
    }

    public function test_invalid_schema_json_is_rejected(): void
    {
        $admin = $this->admin();
        $payload = $this->payload();
        $payload['target_schema'] = '{"columns": []}';

        $this->actingAs($admin)
            ->post('/admin/orders', $payload)
            ->assertSessionHasErrors('target_schema');

        $this->assertSame(0, Order::where('title', 'Тестовый заказ')->count());
    }

    public function test_non_admin_cannot_manage_orders(): void
    {
        $client = User::create([
            'name' => 'Client',
            'email' => 'order.client.'.uniqid().'@example.com',
            'password' => Hash::make('password'),
            'role' => 'user',
        ]);
        $client->forceFill(['email_verified_at' => now()])->save();

        $this->actingAs($client)
            ->get('/admin/orders')
            ->assertForbidden();
    }
}
