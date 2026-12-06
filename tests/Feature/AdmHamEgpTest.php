<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Pet;
use App\Models\PetSpecies;
use App\Models\User;
use App\Services\WheelService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class AdmHamEgpTest extends TestCase
{
    use DatabaseTransactions;

    private function user(string $role = 'user'): User
    {
        $user = User::create([
            'name' => 'Egp '.uniqid(),
            'email' => 'egp.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
            'role' => $role,
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    public function test_admin_can_grant_the_egyptian_hamster(): void
    {
        PetSpecies::updateOrCreate(['slug' => 'adm-ham-egp'], [
            'name' => 'ADM_HamEgp',
            'rarity' => 'legendary',
            'description' => 'Хомяк-фараон.',
            'sprite_type' => 'adm_ham_egp',
            'sort_order' => 99,
            'is_active' => true,
            'is_admin_only' => true,
        ]);

        $admin = $this->user('admin');
        $player = $this->user();

        $this->actingAs($admin)
            ->post("/admin/users/{$player->id}/pet", ['type' => 'adm_ham_egp', 'name' => 'ADM_HamEgp'])
            ->assertSessionHasNoErrors();

        $pet = Pet::where('user_id', $player->id)->where('type', 'adm_ham_egp')->firstOrFail();

        $this->assertNotNull($pet->species_id);
        $this->assertTrue((bool) $pet->species?->is_admin_only);
        $this->assertSame('ADM_HamEgp', $pet->name);
    }

    public function test_admin_only_species_are_not_sold_or_dropped(): void
    {
        $species = PetSpecies::where('slug', 'adm-ham-egp')->firstOrFail();
        $player = $this->user();

        $this->actingAs($player)
            ->get('/shop')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('species', fn ($rows): bool => ! collect($rows)->contains(
                    fn ($row): bool => $row['slug'] === $species->slug,
                )));

        $wheel = app(WheelService::class);

        foreach (range(1, 30) as $ignored) {
            $drawn = $wheel->drawSpecies();

            $this->assertNotSame($species->id, $drawn?->id);
        }
    }

    public function test_admin_only_pet_cannot_be_listed_on_auction(): void
    {
        $species = PetSpecies::where('slug', 'adm-ham-egp')->firstOrFail();
        $player = $this->user();

        $pet = Pet::create([
            'user_id' => $player->id,
            'species_id' => $species->id,
            'type' => 'adm_ham_egp',
            'name' => 'ADM_HamEgp',
            'hunger' => 70,
            'happiness' => 70,
            'level' => 1,
            'experience' => 0,
            'is_active' => false,
            'is_dead' => false,
        ]);

        Order::create([
            'user_id' => $player->id,
            'title' => 'Ценз '.uniqid(),
            'description' => 'Сданный заказ.',
            'reward' => 500,
            'target_schema' => ['tables' => []],
            'trap_blocks' => [],
            'status' => 'completed',
            'difficulty' => 'easy',
        ]);

        $this->actingAs($player)
            ->get('/auction')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('sellable', fn ($items): bool => ! collect($items)->contains(
                    fn ($item): bool => $item['value'] === 'pet:'.$pet->id,
                )));
    }

    public function test_regular_user_cannot_grant_the_pet(): void
    {
        $player = $this->user();
        $other = $this->user();

        $this->actingAs($player)
            ->post("/admin/users/{$other->id}/pet", ['type' => 'adm_ham_egp'])
            ->assertForbidden();
    }
}
