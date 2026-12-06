<?php

namespace Tests\Feature;

use App\Models\AuctionLot;
use App\Models\Order;
use App\Models\Pet;
use App\Models\User;
use App\Models\UserDevice;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class ModerationTest extends TestCase
{
    use DatabaseTransactions;

    private function user(string $role = 'user'): User
    {
        $user = User::create([
            'name' => 'Mod '.uniqid(),
            'email' => 'mod.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
            'role' => $role,
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    public function test_linked_trade_above_market_is_flagged(): void
    {
        $admin = $this->user('admin');
        $seller = $this->user();
        $buyer = $this->user();

        UserDevice::create(['user_id' => $seller->id, 'device_id' => 'shared-mod', 'ip' => '10.0.0.1']);
        UserDevice::create(['user_id' => $buyer->id, 'device_id' => 'shared-mod', 'ip' => '10.0.0.1']);

        $pet = Pet::create([
            'user_id' => $buyer->id,
            'type' => 'kitten',
            'name' => 'Подозрительный лот',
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
            'price' => 1500,
            'starting_price' => 500,
            'status' => 'sold',
            'buyer_id' => $buyer->id,
            'bid_count' => 1,
            'ends_at' => now()->subDay(),
        ]);

        $this->actingAs($admin)
            ->get('/admin/moderation')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Admin/Moderation')
                ->has('trades', 1)
                ->where('trades.0.name', 'Подозрительный лот')
                ->where('trades.0.flags', fn ($flags): bool => collect($flags)->contains('linked_device')
                    && collect($flags)->contains('above_market'))
                ->where('trades.0.seller.devices.0.ip', '10.0.0.1')
                ->where('trades.0.seller.linked_accounts', fn ($ids): bool => collect($ids)->contains($buyer->id)));
    }

    public function test_regular_user_cannot_open_moderation(): void
    {
        $this->actingAs($this->user())
            ->get('/admin/moderation')
            ->assertForbidden();
    }
}
