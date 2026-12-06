<?php

namespace Tests\Feature;

use App\Models\Pet;
use App\Models\PetSpecies;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuctionRarityStartTest extends TestCase
{
    public function test_skin_floors_are_lower_than_pet_floors(): void
    {
        $this->assertLessThan(
            (int) config('economy.auction.min_start.common'),
            (int) config('economy.auction.min_start_skin.common'),
        );
        $this->assertSame(5, (int) config('economy.auction.fee_percent'));
    }

    use DatabaseTransactions;

    private function user(float $balance = 1000): User
    {
        $user = User::create([
            'name' => 'Seller '.uniqid(),
            'email' => 'seller.'.uniqid().'@mail.ru',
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

    public function test_legendary_pet_requires_legendary_start_price(): void
    {
        $species = PetSpecies::firstOrCreate(
            ['slug' => 'test-legend'],
            [
                'name' => 'Тест-легенда',
                'rarity' => 'legendary',
                'description' => 'Тестовый вид.',
                'sprite_type' => 'cat',
                'sort_order' => 99,
                'is_active' => true,
            ],
        );

        $seller = $this->user();

        $pet = Pet::create([
            'user_id' => $seller->id,
            'species_id' => $species->id,
            'type' => 'cat',
            'name' => 'Легенда',
            'hunger' => 50,
            'happiness' => 50,
            'level' => 1,
            'experience' => 0,
            'is_active' => false,
            'is_dead' => false,
        ]);

        $minStart = (int) config('economy.auction.min_start.legendary');

        $this->actingAs($seller)
            ->post('/auction', ['item_type' => 'pet', 'item_id' => $pet->id, 'price' => $minStart - 1])
            ->assertSessionHasErrors('price');

        $this->actingAs($seller)
            ->post('/auction', ['item_type' => 'pet', 'item_id' => $pet->id, 'price' => $minStart])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('auction_lots', [
            'seller_id' => $seller->id,
            'item_id' => $pet->id,
            'status' => 'active',
        ]);
    }

    public function test_common_pet_can_start_cheaper_than_legendary(): void
    {
        $seller = $this->user();

        $pet = Pet::create([
            'user_id' => $seller->id,
            'type' => 'kitten',
            'name' => 'Обычный',
            'hunger' => 50,
            'happiness' => 50,
            'level' => 1,
            'experience' => 0,
            'is_active' => false,
            'is_dead' => false,
        ]);

        $commonMin = (int) config('economy.auction.min_start.common');

        $this->actingAs($seller)
            ->post('/auction', ['item_type' => 'pet', 'item_id' => $pet->id, 'price' => $commonMin])
            ->assertSessionHasNoErrors();

        $this->assertGreaterThan((int) config('economy.auction.min_start.common'), (int) config('economy.auction.min_start.legendary'));
    }
}
