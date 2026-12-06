<?php

namespace Tests\Feature;

use App\Models\Pet;
use App\Models\PetSpecies;
use App\Models\User;
use App\Services\WheelService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SpeciesDropsTest extends TestCase
{
    use DatabaseTransactions;

    private function user(float $balance = 500000): User
    {
        $user = User::create([
            'name' => 'Drop Tester',
            'email' => 'drop.tester+'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
            'balance' => $balance,
        ]);

        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    public function test_draw_species_respects_the_seeded_catalog(): void
    {
        $service = app(WheelService::class);
        $weights = config('rarity.drop_weights');

        $this->assertNotEmpty($weights);

        for ($i = 0; $i < 200; $i++) {
            $species = $service->drawSpecies();

            $this->assertInstanceOf(PetSpecies::class, $species);
            $this->assertArrayHasKey($species->rarity, $weights);
            $this->assertTrue($species->is_active);
        }
    }

    public function test_main_wheel_pet_prize_creates_a_pet_with_species_id(): void
    {
        $user = $this->user();
        $wheel = app(WheelService::class);
        $pet = null;

        for ($i = 0; $i < 250 && $pet === null; $i++) {
            $result = $wheel->spin($user);
            $pet = Pet::where('user_id', $user->id)->whereNotNull('species_id')->first();
        }

        $this->assertNotNull($pet, 'No pet prize was drawn in 250 spins.');
        $this->assertNotNull($pet->species_id);
        $this->assertNotNull(PetSpecies::find($pet->species_id));
    }

    public function test_shop_purchase_creates_a_pet_and_deducts_yuan(): void
    {
        $species = PetSpecies::where('is_active', true)->orderBy('sort_order')->firstOrFail();
        $price = (int) config("rarity.shop_prices.{$species->rarity}");
        $user = $this->user(100000);
        $before = (float) $user->balance;

        $response = $this->actingAs($user)->post("/shop/pet/{$species->id}");

        $response->assertSessionHasNoErrors();
        $response->assertSessionHas('success');

        $pet = Pet::where('user_id', $user->id)->where('species_id', $species->id)->first();

        $this->assertNotNull($pet);
        $this->assertSame($species->sprite_type, $pet->type);
        $this->assertSame($before - $price, (float) $user->fresh()->balance);
    }

    public function test_shop_purchase_rejects_insufficient_balance(): void
    {
        $species = PetSpecies::where('is_active', true)->orderBy('sort_order')->firstOrFail();
        $user = $this->user(1);

        $response = $this->actingAs($user)->post("/shop/pet/{$species->id}");

        $response->assertRedirect(route('shop.index'));
        $response->assertSessionHas('error');
        $this->assertSame(0, Pet::where('user_id', $user->id)->count());
        $this->assertSame(1.0, (float) $user->fresh()->balance);
    }

    public function test_dev_rarity_preview_is_not_available_outside_local(): void
    {
        $this->assertNotSame('local', app()->environment());

        $this->get('/dev/rarity-preview')->assertNotFound();
    }
}
