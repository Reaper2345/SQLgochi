<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Pet;
use App\Models\PetSkin;
use App\Models\User;
use App\Models\WheelPrize;
use App\Services\SkinWheelService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class SkinEquipmentTest extends TestCase
{
    use DatabaseTransactions;

    private function user(): User
    {
        $user = User::create([
            'name' => 'Wardrobe '.uniqid(),
            'email' => 'wardrobe.'.uniqid().'@mail.ru',
            'password' => Hash::make('password123'),
        ]);
        $user->forceFill(['email_verified_at' => now()])->save();

        return $user;
    }

    public function test_every_skin_equips_for_every_pet_type(): void
    {
        $user = $this->user();
        $skins = PetSkin::all();

        $this->assertGreaterThanOrEqual(6, $skins->count());

        foreach ($skins as $skin) {
            $this->assertContains(
                $skin->layer_type ?? $skin->type,
                ['hat', 'glasses', 'collar', 'shirt', 'background'],
                "Скин {$skin->name} имеет неизвестный слой.",
            );
        }

        $user->skins()->syncWithoutDetaching(
            $skins->mapWithKeys(fn (PetSkin $skin): array => [$skin->id => ['is_equipped' => false]])->all(),
        );

        $types = ['kitten', 'cat', 'matted_cat', 'hamster', 'dog', 'adm_ham_egp'];

        foreach ($types as $index => $type) {
            $pet = Pet::create([
                'user_id' => $user->id,
                'type' => $type,
                'name' => 'Питомец '.$type,
                'hunger' => 60,
                'happiness' => 60,
                'level' => 1,
                'experience' => 0,
                'is_active' => false,
                'is_dead' => false,
            ]);

            $this->actingAs($user)->post("/pets/{$pet->id}/activate")->assertSessionHasNoErrors();

            foreach ($skins as $skin) {
                $response = $this->actingAs($user)->post("/pet/equip-skin/{$skin->id}");
                $response->assertSessionHasNoErrors();
                $response->assertSessionMissing('error');
            }

            $equipped = $user->fresh()->skins()->wherePivot('is_equipped', true)->get();

            $this->assertGreaterThan(1, $equipped->count(), "На {$type} должно надеваться несколько слотов.");
            $this->assertSame(
                $equipped->count(),
                $equipped->map(fn (PetSkin $skin) => $skin->layer_type ?? $skin->type)->unique()->count(),
                "На {$type} не должно быть двух скинов одного слота.",
            );
        }
    }

    public function test_admin_only_shirts_are_not_awarded_or_sold(): void
    {
        $user = $this->user();
        $skin = PetSkin::where('is_admin_only', true)->firstOrFail();

        WheelPrize::create([
            'wheel_slug' => 'skins',
            'prize_type' => 'skin',
            'prize_id' => $skin->id,
            'weight' => 10,
            'is_active' => true,
        ]);

        $prizes = app(SkinWheelService::class)->prizes();

        $this->assertFalse($prizes->contains('prize_id', $skin->id));

        $user->skins()->attach($skin->id, ['is_equipped' => false]);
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

        $this->actingAs($user)
            ->get('/auction')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('sellable', fn ($items): bool => ! collect($items)->contains(
                    fn ($item): bool => $item['value'] === 'skin:'.$skin->id,
                )));
    }

    public function test_admin_catalog_supports_shirt_slot(): void
    {
        $admin = $this->user();
        $admin->forceFill(['role' => 'admin'])->save();

        $this->actingAs($admin)
            ->get('/admin/catalog')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('slots', fn ($slots): bool => collect($slots)->contains('shirt')));
    }
}
