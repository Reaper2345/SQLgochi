<?php

namespace Tests\Feature;

use App\Models\AuctionLot;
use App\Models\Order;
use App\Models\Pet;
use App\Models\User;
use App\Models\UserDevice;
use App\Services\DeviceService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class DeviceRulesTest extends TestCase
{
    use DatabaseTransactions;

    private function user(float $balance = 5000): User
    {
        $user = User::create([
            'name' => 'Device '.uniqid(),
            'email' => 'device.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
            'balance' => $balance,
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        Order::create([
            'user_id' => $user->id,
            'title' => 'Ценз '.uniqid(),
            'description' => 'Сданный заказ.',
            'reward' => 500,
            'target_schema' => ['tables' => []],
            'trap_blocks' => [],
            'status' => 'completed',
            'difficulty' => 'easy',
        ]);

        return $user;
    }

    private function lot(User $seller): AuctionLot
    {
        $pet = Pet::create([
            'user_id' => $seller->id,
            'type' => 'kitten',
            'name' => 'Лот '.uniqid(),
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
            'price' => 500,
            'starting_price' => 500,
            'status' => 'active',
            'bid_count' => 0,
            'ends_at' => now()->addDay(),
        ]);
    }

    public function test_middleware_records_device_and_ip(): void
    {
        $user = $this->user();

        $this->actingAs($user)
            ->withUnencryptedCookie(DeviceService::COOKIE, 'device-abc')
            ->get('/dashboard')
            ->assertOk();

        $this->assertDatabaseHas('user_devices', [
            'user_id' => $user->id,
            'device_id' => 'device-abc',
        ]);
    }

    public function test_accounts_sharing_a_device_are_linked(): void
    {
        $first = $this->user();
        $second = $this->user();

        UserDevice::create(['user_id' => $first->id, 'device_id' => 'shared-device']);
        UserDevice::create(['user_id' => $second->id, 'device_id' => 'shared-device']);

        $this->assertTrue(app(DeviceService::class)->linked($first, $second));
        $this->assertContains($second->id, app(DeviceService::class)->linkedUserIds($first));
    }

    public function test_bid_between_linked_accounts_is_blocked(): void
    {
        $seller = $this->user(0);
        $bidder = $this->user(5000);
        $lot = $this->lot($seller);

        UserDevice::create(['user_id' => $seller->id, 'device_id' => 'one-phone']);
        UserDevice::create(['user_id' => $bidder->id, 'device_id' => 'one-phone']);

        $this->actingAs($bidder)
            ->post("/auction/{$lot->id}/bid", ['amount' => 500])
            ->assertSessionHas('error');

        $this->assertSame(0, $lot->fresh()->bid_count);
        $this->assertNull($lot->fresh()->buyer_id);
    }

    public function test_rules_page_is_available(): void
    {
        $this->actingAs($this->user())
            ->get('/rules')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Rules'));
    }
}
