<?php

namespace Tests\Feature;

use App\Models\AdminLog;
use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminAuditTest extends TestCase
{
    use DatabaseTransactions;

    private function admin(): User
    {
        $user = User::create([
            'name' => 'Audit Admin',
            'email' => 'audit.admin.'.uniqid().'@example.com',
            'password' => Hash::make('password'),
            'role' => 'admin',
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    private function user(): User
    {
        return User::create([
            'name' => 'Audit Player',
            'email' => 'audit.player.'.uniqid().'@example.com',
            'password' => Hash::make('password'),
        ]);
    }

    private function payload(): array
    {
        return [
            'title' => 'Заказ для журнала',
            'description' => 'Бриф для проверки аудита.',
            'reward' => 900,
            'difficulty' => 'easy',
            'target_schema' => json_encode([
                'tables' => [
                    ['name' => 'gadgets', 'columns' => [['name' => 'id', 'type' => 'bigint']]],
                ],
            ]),
            'trap_blocks' => json_encode([]),
        ];
    }

    public function test_creating_an_order_writes_an_admin_log(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/admin/orders', $this->payload())->assertSessionHasNoErrors();

        $order = Order::where('title', 'Заказ для журнала')->firstOrFail();

        $this->assertDatabaseHas('admin_logs', [
            'admin_id' => $admin->id,
            'action' => 'order.created',
            'target_type' => 'order',
            'target_id' => $order->id,
        ]);

        $this->assertSame(1, AdminLog::where('action', 'order.created')->count());
    }

    public function test_money_grant_is_logged(): void
    {
        $admin = $this->admin();
        $player = $this->user();

        $this->actingAs($admin)
            ->post("/admin/users/{$player->id}/money", ['amount' => 250])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('admin_logs', [
            'admin_id' => $admin->id,
            'action' => 'user.money',
            'target_id' => $player->id,
        ]);
    }

    public function test_admin_can_search_users(): void
    {
        $admin = $this->admin();
        $token = 'ZetaSearch'.uniqid();

        $target = User::create([
            'name' => $token,
            'email' => strtolower($token).'@example.com',
            'password' => Hash::make('password'),
        ]);

        $this->actingAs($admin)
            ->get('/admin?q='.urlencode($token))
            ->assertOk()
            ->assertInertia(fn (\Inertia\Testing\AssertableInertia $page) => $page
                ->where('filters.q', $token)
                ->where('users.total', 1)
                ->where('users.data.0.id', $target->id));
    }

    public function test_admin_search_without_results_returns_empty_page(): void
    {
        $this->actingAs($this->admin())
            ->get('/admin?q=zzz-no-such-user')
            ->assertOk()
            ->assertInertia(fn (\Inertia\Testing\AssertableInertia $page) => $page
                ->where('users.total', 0)
                ->where('filters.q', 'zzz-no-such-user'));
    }

    public function test_admin_can_export_orders_csv(): void
    {
        $admin = $this->admin();

        $response = $this->actingAs($admin)->get('/admin/export/orders');

        $response->assertOk();
        $this->assertStringContainsString('text/csv', (string) $response->headers->get('content-type'));
        $this->assertStringContainsString('ID;Пользователь', $response->streamedContent());
    }

    public function test_regular_user_cannot_export(): void
    {
        $response = $this->actingAs($this->user())->get('/admin/export/users');

        // Middleware admin уводит обычных пользователей редиректом.
        $response->assertRedirect();
        $this->assertNotSame(200, $response->getStatusCode());
    }
}
