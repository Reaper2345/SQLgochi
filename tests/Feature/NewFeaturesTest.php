<?php

namespace Tests\Feature;

use App\Models\AdminLog;
use App\Models\AuctionBid;
use App\Models\AuctionLot;
use App\Models\Order;
use App\Models\Pet;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class NewFeaturesTest extends TestCase
{
    use DatabaseTransactions;

    private function user(float $balance = 5000): User
    {
        $user = User::create([
            'name' => 'Feature '.uniqid(),
            'email' => 'feature.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
            'balance' => $balance,
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    private function completedOrder(User $user, string $title): Order
    {
        return Order::create([
            'user_id' => $user->id,
            'title' => $title,
            'description' => 'Проверка активности.',
            'reward' => 800,
            'target_schema' => ['tables' => []],
            'trap_blocks' => [],
            'status' => 'completed',
            'difficulty' => 'easy',
        ]);
    }

    public function test_auction_history_shows_trades_and_bids(): void
    {
        $seller = $this->user();
        $buyer = $this->user();

        $pet = Pet::create([
            'user_id' => $buyer->id,
            'type' => 'kitten',
            'name' => 'Исторический лот',
            'hunger' => 50,
            'happiness' => 50,
            'level' => 1,
            'experience' => 0,
            'is_active' => false,
            'is_dead' => false,
        ]);

        $lot = AuctionLot::create([
            'seller_id' => $seller->id,
            'item_type' => 'pet',
            'item_id' => $pet->id,
            'price' => 900,
            'starting_price' => 500,
            'status' => 'sold',
            'buyer_id' => $buyer->id,
            'bid_count' => 1,
            'ends_at' => now()->subDay(),
        ]);

        AuctionBid::create([
            'auction_lot_id' => $lot->id,
            'user_id' => $buyer->id,
            'amount' => 900,
        ]);

        $this->actingAs($buyer)
            ->get('/auction/history')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('AuctionHistory')
                ->has('trades', 1)
                ->where('trades.0.role', 'bought')
                ->where('trades.0.name', 'Исторический лот')
                ->has('bids', 1)
                ->where('bids.0.amount', 900));
    }

    public function test_profile_activity_contains_completed_order(): void
    {
        $user = $this->user();
        $this->completedOrder($user, 'Лента активности');

        $achievement = \App\Models\Achievement::create([
            'key' => 'activity_test_'.uniqid(),
            'title' => 'Активный тест',
            'description' => 'Проверка ленты.',
            'icon' => '★',
            'reward' => 100,
            'sort_order' => 99,
        ]);
        $user->achievements()->attach($achievement->id, ['unlocked_at' => now()]);

        $seller = $this->user();
        $pet = Pet::create([
            'user_id' => $user->id,
            'type' => 'kitten',
            'name' => 'Лот активности',
            'hunger' => 50,
            'happiness' => 50,
            'level' => 1,
            'experience' => 0,
            'is_active' => false,
            'is_dead' => false,
        ]);
        AuctionLot::create([
            'seller_id' => $seller->id,
            'item_type' => 'pet',
            'item_id' => $pet->id,
            'price' => 700,
            'starting_price' => 500,
            'status' => 'sold',
            'buyer_id' => $user->id,
            'bid_count' => 1,
            'ends_at' => now()->subDay(),
        ]);

        $this->actingAs($user)
            ->get('/profile')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Profile')
                ->has('activity')
                ->where('activity', fn ($rows): bool => collect($rows)->contains(
                    fn ($row): bool => $row['type'] === 'order' && str_contains($row['title'], 'Лента активности'),
                ) && collect($rows)->contains(fn ($row): bool => $row['type'] === 'achievement')
                    && collect($rows)->contains(fn ($row): bool => $row['type'] === 'auction')));
    }

    public function test_admin_users_can_be_sorted_by_balance(): void
    {
        $admin = $this->user();
        $admin->forceFill(['role' => 'admin'])->save();

        $max = (float) User::max('balance');

        $this->actingAs($admin)
            ->get('/admin?sort=balance&dir=desc')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('sorts.sort', 'balance')
                ->where('sorts.dir', 'desc')
                ->where('users.data.0.balance', fn ($value): bool => (float) $value === $max));
    }

    public function test_admin_logs_can_be_sorted_by_action(): void
    {
        $admin = $this->user();
        $admin->forceFill(['role' => 'admin'])->save();

        AdminLog::create(['admin_id' => $admin->id, 'action' => 'zzz.test', 'description' => 'z', 'created_at' => now()]);
        AdminLog::create(['admin_id' => $admin->id, 'action' => 'aaa.test', 'description' => 'a', 'created_at' => now()]);

        $this->actingAs($admin)
            ->get('/admin/logs?sort=action&dir=asc')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('sorts.sort', 'action')
                ->where('sorts.dir', 'asc')
                ->where('logs.data', function ($rows): bool {
                    $actions = collect($rows)->pluck('action')->all();
                    $sorted = $actions;
                    sort($sorted);

                    return $actions === $sorted;
                }));
    }

    public function test_public_directory_does_not_shadow_the_pets_route(): void
    {
        $admin = $this->user();
        $admin->forceFill(['role' => 'admin'])->save();

        $this->assertDirectoryDoesNotExist(public_path('pets'));
        $this->actingAs($admin)->get('/pets')->assertOk();
    }

    public function test_backup_and_restore_commands_are_registered(): void
    {
        $this->assertArrayHasKey('db:backup', Artisan::all());
        $this->assertArrayHasKey('db:restore', Artisan::all());
        $this->assertGreaterThan(0, (int) config('backup.keep'));
    }

    public function test_health_endpoint_reports_status(): void
    {
        $this->get('/health')
            ->assertOk()
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('database', true)
            ->assertJsonStructure(['status', 'database', 'time'])
            ->assertJsonMissingPath('queue_pending')
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'DENY');
    }

    public function test_health_details_are_admin_only(): void
    {
        $admin = $this->user();
        $admin->forceFill(['role' => 'admin'])->save();

        $this->actingAs($admin)
            ->get('/health')
            ->assertOk()
            ->assertJsonStructure([
                'status', 'database', 'time', 'queue_pending', 'last_backup_at',
                'disk_free_mb', 'disk_total_mb',
            ]);
    }

    public function test_restore_rejects_unknown_file(): void
    {
        $this->artisan('db:restore missing-backup.sql.gz --force')
            ->assertFailed();
    }
}
