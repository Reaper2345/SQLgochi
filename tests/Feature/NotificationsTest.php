<?php

namespace Tests\Feature;

use App\Models\AppNotification;
use App\Models\AuctionLot;
use App\Models\Pet;
use App\Models\User;
use App\Jobs\SendPushNotification;
use App\Services\NotificationService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class NotificationsTest extends TestCase
{
    use DatabaseTransactions;

    private function user(float $balance = 10000): User
    {
        $user = User::create([
            'name' => 'Notified '.uniqid(),
            'email' => 'notify.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
            'balance' => $balance,
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        \App\Models\Order::create([
            'user_id' => $user->id,
            'title' => 'Торговый ценз '.uniqid(),
            'description' => 'Сданный заказ для доступа к аукциону.',
            'reward' => 500,
            'target_schema' => ['tables' => []],
            'trap_blocks' => [],
            'status' => 'completed',
            'difficulty' => 'easy',
        ]);

        return $user;
    }

    private function lot(User $seller, float $start = 500): AuctionLot
    {
        $pet = Pet::create([
            'user_id' => $seller->id,
            'type' => 'kitten',
            'name' => 'Уведомляемый лот',
            'hunger' => 50,
            'happiness' => 50,
            'level' => 1,
            'experience' => 0,
            'is_active' => false,
            'is_dead' => false,
        ]);

        return AuctionLot::create([
            'seller_id' => $seller->id,
            'item_type' => 'pet',
            'item_id' => $pet->id,
            'price' => $start,
            'starting_price' => $start,
            'status' => 'active',
            'bid_count' => 0,
            'ends_at' => now()->addDay(),
        ]);
    }

    public function test_outbid_notification_is_sent_to_previous_leader(): void
    {
        $seller = $this->user();
        $first = $this->user();
        $second = $this->user();
        $lot = $this->lot($seller);

        $this->actingAs($first)->post("/auction/{$lot->id}/bid", ['amount' => 500]);
        $this->assertSame(0, AppNotification::where('user_id', $first->id)->count());

        $this->actingAs($second)->post("/auction/{$lot->id}/bid", ['amount' => 600]);

        $this->assertSame(1, AppNotification::where('user_id', $first->id)->count());
        $this->assertDatabaseHas('notifications', [
            'user_id' => $first->id,
            'type' => 'auction_outbid',
        ]);
    }

    public function test_broadcast_reaches_only_verified_non_banned_players(): void
    {
        Queue::fake();

        $verified = $this->user();
        $unverified = User::create([
            'name' => 'Unverified '.uniqid(),
            'email' => 'unverified.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
        ]);
        $banned = $this->user();
        $banned->forceFill(['is_banned' => true])->save();

        $count = app(NotificationService::class)->broadcast(
            'competitive_order',
            'Срочный заказ',
            'Появился новый срочный заказ.',
        );

        $this->assertGreaterThanOrEqual(1, $count);
        $this->assertDatabaseHas('notifications', [
            'user_id' => $verified->id,
            'type' => 'competitive_order',
        ]);
        $this->assertDatabaseMissing('notifications', ['user_id' => $unverified->id]);
        $this->assertDatabaseMissing('notifications', ['user_id' => $banned->id]);
        Queue::assertPushed(SendPushNotification::class);
    }

    public function test_notifications_endpoint_and_read_all(): void
    {
        $user = $this->user();

        AppNotification::create([
            'user_id' => $user->id,
            'type' => 'info',
            'title' => 'Проверка',
            'message' => 'Тестовое уведомление.',
        ]);

        $this->actingAs($user)
            ->getJson('/notifications')
            ->assertOk()
            ->assertJsonPath('unread', 1)
            ->assertJsonCount(1, 'notifications');

        $this->actingAs($user)
            ->post('/notifications/read-all')
            ->assertRedirect();

        $this->assertSame(0, AppNotification::where('user_id', $user->id)->whereNull('read_at')->count());
    }
}
