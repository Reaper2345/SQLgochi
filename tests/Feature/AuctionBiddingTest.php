<?php

namespace Tests\Feature;

use App\Models\AuctionLot;
use App\Models\Pet;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuctionBiddingTest extends TestCase
{
    use DatabaseTransactions;

    private function user(float $balance = 10000): User
    {
        $user = User::create([
            'name' => 'Bidder '.uniqid(),
            'email' => 'bidder.'.uniqid().'@mail.ru',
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
            'price' => $start,
            'starting_price' => $start,
            'status' => 'active',
            'bid_count' => 0,
            'ends_at' => now()->addDay(),
        ]);
    }

    public function test_start_price_is_the_floor_and_bids_raise_it(): void
    {
        $seller = $this->user(0);
        $bidder = $this->user();
        $lot = $this->lot($seller, 500);

        $this->actingAs($bidder)
            ->post("/auction/{$lot->id}/bid", ['amount' => 100])
            ->assertSessionHas('error');

        $this->actingAs($bidder)
            ->post("/auction/{$lot->id}/bid", ['amount' => 500])
            ->assertSessionHas('success');

        $lot->refresh();
        $this->assertSame(1, $lot->bid_count);
        $this->assertSame(500.0, (float) $lot->price);
        $this->assertSame($bidder->id, $lot->buyer_id);

        // Следующая ставка: +5% (не меньше 50) — 600 отклоняется, 525 проходит.
        $other = $this->user();

        $this->actingAs($other)
            ->post("/auction/{$lot->id}/bid", ['amount' => 520])
            ->assertSessionHas('error');

        $this->actingAs($other)
            ->post("/auction/{$lot->id}/bid", ['amount' => 600])
            ->assertSessionHas('success');

        $this->assertSame(600.0, (float) $lot->fresh()->price);
        $this->assertSame($other->id, $lot->fresh()->buyer_id);
    }

    public function test_seller_cannot_bid_and_cannot_cancel_after_bids(): void
    {
        $seller = $this->user(0);
        $bidder = $this->user();
        $lot = $this->lot($seller);

        $this->actingAs($seller)
            ->post("/auction/{$lot->id}/bid", ['amount' => 500])
            ->assertSessionHas('error');

        $this->actingAs($bidder)->post("/auction/{$lot->id}/bid", ['amount' => 500]);

        $this->actingAs($seller)
            ->delete("/auction/{$lot->id}")
            ->assertSessionHas('error');

        $this->assertSame('active', $lot->fresh()->status);
    }

    public function test_expired_lot_transfers_item_and_pays_seller(): void
    {
        $seller = $this->user(0);
        $bidder = $this->user(5000);
        $lot = $this->lot($seller, 500);

        $this->actingAs($bidder)->post("/auction/{$lot->id}/bid", ['amount' => 500]);

        $lot->forceFill(['ends_at' => now()->subMinute()])->save();

        // Любой заход в аукцион закрывает истёкшие лоты.
        $this->actingAs($bidder)->get('/auction')->assertOk();

        $lot->refresh();

        $this->assertSame('sold', $lot->status);
        $this->assertSame(4500.0, (float) $bidder->fresh()->balance);
        $this->assertSame(475.0, (float) $seller->fresh()->balance); // 5% комиссия
        $this->assertSame($bidder->id, Pet::find($lot->item_id)?->user_id);
    }

    public function test_expired_lot_without_bids_is_cancelled(): void
    {
        $seller = $this->user(0);
        $lot = $this->lot($seller);
        $lot->forceFill(['ends_at' => now()->subMinute()])->save();

        $lot->forceFill(['ends_at' => now()->subMinute()])->save();

        $this->actingAs($seller)->get('/auction')->assertOk();

        $this->assertSame('cancelled', $lot->fresh()->status);
    }
}
