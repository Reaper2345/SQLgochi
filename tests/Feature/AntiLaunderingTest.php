<?php

namespace Tests\Feature;

use App\Models\AuctionLot;
use App\Models\Order;
use App\Models\Pet;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AntiLaunderingTest extends TestCase
{
    use DatabaseTransactions;

    private function user(float $balance = 5000, bool $withCompletedOrder = true): User
    {
        $user = User::create([
            'name' => 'Laundry '.uniqid(),
            'email' => 'laundry.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
            'balance' => $balance,
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        if ($withCompletedOrder) {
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
        }

        return $user;
    }

    private function pet(User $owner): Pet
    {
        return Pet::create([
            'user_id' => $owner->id,
            'type' => 'kitten',
            'name' => 'Лот '.uniqid(),
            'hunger' => 50,
            'happiness' => 50,
            'level' => 1,
            'experience' => 0,
            'is_active' => false,
            'is_dead' => false,
        ]);
    }

    private function lot(User $seller, Pet $pet, float $start = 500): AuctionLot
    {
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

    public function test_new_account_without_orders_cannot_list_or_bid(): void
    {
        $newbie = $this->user(5000, false);
        $pet = $this->pet($newbie);

        $this->actingAs($newbie)
            ->post('/auction', ['item_type' => 'pet', 'item_id' => $pet->id, 'price' => 500])
            ->assertSessionHasErrors('auction');

        $seller = $this->user();
        $lot = $this->lot($seller, $this->pet($seller));

        $this->actingAs($newbie)
            ->post("/auction/{$lot->id}/bid", ['amount' => 600])
            ->assertSessionHasErrors('auction');

        $this->assertSame(0, $lot->fresh()->bid_count);
    }

    public function test_price_above_market_cap_is_rejected(): void
    {
        $seller = $this->user();
        $pet = $this->pet($seller);

        // Обычный питомец: рынок 500, потолок 1500 при множителе 3.
        $this->actingAs($seller)
            ->post('/auction', ['item_type' => 'pet', 'item_id' => $pet->id, 'price' => 2000])
            ->assertSessionHasErrors('price');

        $this->assertSame(0, AuctionLot::where('item_id', $pet->id)->count());
    }

    public function test_wash_trade_above_market_pays_progressive_fee(): void
    {
        $seller = $this->user(0);
        $bidder = $this->user(5000);
        $lot = $this->lot($seller, $this->pet($seller), 500);

        $this->actingAs($bidder)->post("/auction/{$lot->id}/bid", ['amount' => 1500]);

        $lot->forceFill(['ends_at' => now()->subMinute()])->save();
        $this->actingAs($bidder)->get('/auction')->assertOk();

        // 1500: базовая комиссия 5% (75) + 30% с превышения рынка (1000 * 30% = 300).
        $this->assertSame(1125.0, (float) $seller->fresh()->balance);
        $this->assertSame(3500.0, (float) $bidder->fresh()->balance);
    }
}
